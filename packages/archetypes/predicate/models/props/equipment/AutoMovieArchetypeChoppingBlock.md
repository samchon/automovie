# src/models/props/equipment/AutoMovieArchetypeChoppingBlock.ts#AutoMovieArchetypeChoppingBlock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A sawn round is one wooden cylinder with its cut face on top. An axe that lands there meets a solid; no notch or split is made in it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Radius, height and mass are required, and the face's width is twice the radius. Weight and size are not tied to a wood's density.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

One test covers the cut face with the top surface over a block that stands on the floor. Another reports a radius that is not positive. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
