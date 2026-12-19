const morgan = require('morgan')
const cors = require('cors')
require('dotenv').config()
const PhoneEntry = require('./models/phone')
const express = require('express')
const app = express()

app.use(cors())
app.use(express.json())

app.use(express.static('dist'))

morgan.token('body', function (req) { return JSON.stringify(req.body) })
app.use(morgan(':method :url :status :res[content-length] - :response-time ms :body'))

app.get('/info', (request, response) => {
  PhoneEntry.countDocuments({}).then(count => {
    response.send(`<p>Phonebook has info for ${count} people</p><p>${new Date()}</p>`)
  })
})

app.get('/api/persons', (request, response) => {
  PhoneEntry.find({}).then(res => {
    response.json(res)
  })
})

app.get('/api/persons/:id', (request, response, next) => {
  const id = request.params.id
  PhoneEntry.findById(id)
    .then(person => {
      if (person) {
        response.json(person)
      } else {
        response.status(404).end()
      }
    })
    .catch(error => next(error))
})

app.put('/api/persons/:id', (request, response, next) => {
  const { name, number } = request.body

  PhoneEntry.findById(request.params.id)
    .then(person => {
      if (!person) {
        return response.status(404).end()
      }

      person.name = name
      person.number = number

      return person.save().then((updatedPerson) => {
        response.json(updatedPerson)
      })
    })
    .catch(error => next(error))
})

app.delete('/api/persons/:id', (request, response, next) => {
  const id = request.params.id
  PhoneEntry.findByIdAndDelete(id)
    .then(() => {
      response.status(204).end()
    })
    .catch(error => next(error))
})

app.post('/api/persons', (request, response, next) => {
  const person = request.body
  if (!person.number) {
    return response.status(400).json({ error: 'number is missing' })
  }
  const newPersonName = person.name
  if (!newPersonName) {
    return response.status(400).json({ error: 'name is missing' })
  }

  PhoneEntry.findOne({ name: newPersonName })
    .then(existingPerson => {
      if (existingPerson) {
        return existingPerson.updateOne({ number: person.number }, { runValidators: true })
          .then((updatedPerson) => {
            return response.json(updatedPerson)
          })
      }
      const newPerson = new PhoneEntry({
        name: newPersonName,
        number: person.number
      })

      return newPerson.save().then(savedPerson => {
        return response.json(savedPerson)
      })
    })
    .catch(error => next(error))
})

const errorHandler = (error, request, response, next) => {
  console.error(error.message)

  if (error.name === 'CastError') {
    return response.status(400).send({ error: 'malformatted id' })
  } else if (error.name === 'ValidationError') {
    return response.status(400).json({ error: error.message })
  }

  next(error)
}

app.use(errorHandler)

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})