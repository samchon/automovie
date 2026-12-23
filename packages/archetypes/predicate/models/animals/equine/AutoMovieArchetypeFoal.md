# src/models/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A foal is an equid with one more dimension, its age in days, limited from birth to weaning. Size, girth, mass and proportions are those the author measured at that age.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Age is recorded and checked against its limits; no growth curve turns it into a height or a mass, and no mature proportions are scaled down.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `foal.test.ts` compiles four published ages with their own sizes and weights, builds the same body for one specimen at both age limits, and refuses an age one day outside either.

- satisfied: true
