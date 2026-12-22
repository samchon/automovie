# src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.walk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A legged movement with a table of one gait, `walk`, on two feet. The compiler plants the feet along the path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The leg height and the species' measured rows are parameters. The primitive states that the right foot lands half a stride after the left.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The stock pigeon walks a quarter of a metre from two places in the test. A foot on the ground has to lie on the floor and may not slip between two samples.

# src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.bindWings

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a supplied course with a `wings` travel. The compiler turns the wing hinges through the stroke.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the wing dimensions, the stroke, its mode and the hinges are parameters.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file plays the authored wingbeat over a supplied course.

# src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The wings of `bindWings` on a `flight` course. The compiler flies the legs and beats the wings on one clock.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The start, the legs, the limits and the wings are parameters. A climb in rising air is part of the authored legs.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file flaps and bounds the stock bird on its own hinges. Gliding and soaring have no test here.
