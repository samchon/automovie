# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declare the four halter crossings and optional bight lock with a duration per pass.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.tie` returns a `hitch` literal mapping four halter-hitch crossings (plus an optional fifth locking pass) to intervals `start + index * pass` through `start + (index + 1) * pass`; rope geometry and knot paths are solved by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine act tie declares a locked halter hitch with the authored passes` in `AutoMovieMotionEquine.test.ts` checks `type === 'hitch'`, five timed passes ending at `[1, 2, 3, 4, 5]`, and successful compilation via `playMovement`.
