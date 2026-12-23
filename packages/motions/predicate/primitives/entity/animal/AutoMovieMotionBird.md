# src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.walk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A legged movement with a table of one gait, `walk`, on the rig's two named feet. The compiler plants the feet along the path. The height of the leg is a measure of the rig that is asked for again; the `@todo` at the field waits for a table that reads it.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The feet, when each of them lands, the leg height and the species' measured rows are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The stock pigeon walks a quarter of a metre from two places in the test. A foot on the ground has to lie on the floor and may not slip between two samples. Another bird, and phases that are not even, are not walked.

- satisfied: false

# src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.bindWings

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a supplied course with a `wings` travel. The compiler turns the wing hinges through the stroke.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the wing dimensions, the stroke, its mode and the hinges are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file plays the authored wingbeat over a supplied course. It is one bird, and the other modes of the stroke are not read.

- satisfied: false

# src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The wings of `bindWings` on a `flight` course. The compiler flies the legs and beats the wings on one clock.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The start, the legs, the limits and the wings are parameters. A climb in rising air is part of the authored legs.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file flaps and bounds the stock bird on its own hinges. Gliding and soaring have no test here. The bird's place on its course is not read, and another bird does not fly.

- satisfied: false
