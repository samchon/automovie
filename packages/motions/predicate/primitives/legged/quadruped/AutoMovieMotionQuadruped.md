# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.attend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A standing animal turns its head after a cue and may sit down. The way between the postures is interpolated by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Four instants of the author become keys.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

No animal is seen attending in a test.

# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.face

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Neck and head get targets on top of a given movement. They are followed live.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It adds one field to a copy.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The keys must stay the same, one attention must be added, and the film compiles.

# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.lie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Going down, rolling over and getting up are keys at the author's instants. The contact of chest and side with the ground is solved.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A roll adds four keys and nothing else.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

It has no test yet, with or without the roll.

# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.shake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Links roll about their own axes while the animal stands. The oscillation is evaluated by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Its window is also the time of standing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A wet dog that shakes is not among the tests.

# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.sit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A standing animal is lowered to its haunches between two instants.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Two keys are written.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

It is the movement to which the test of `face` adds a look, and there it compiles.

# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.stand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The sitting animal rises again to a square stand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is the sit with its two keys exchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The rise is not played anywhere. Its match with a sit before it is up to the author.
