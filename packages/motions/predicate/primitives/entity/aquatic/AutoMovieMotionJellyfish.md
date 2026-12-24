# src/primitives/entity/aquatic/AutoMovieMotionJellyfish.ts#AutoMovieMotionJellyfish.pulse

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `jet` course without a reversal. The compiler finds the thrust, the drag and the travel of every pulse.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `AutoMovieMotionJet.swim`. The bell's dimensions, the pulse timing and the straight course are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Each pulse names its three phases and drives the body along its course, whichever way that goes, as far as the last. A wider bell drives it further, a reversed one brings it back, and phases longer than the pulse are refused.

- satisfied: true
