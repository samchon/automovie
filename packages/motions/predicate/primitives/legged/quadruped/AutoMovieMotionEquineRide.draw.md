# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.draw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Apply the supplied bearing observations to a pull at the named harness site.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.draw` returns `{ ...props, links: ['neck', 'head'] }` directly without interpolating load-bearing shares or computing draught posture lean locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride draw compiles a legged movement leaning into its load` in `AutoMovieMotionEquineRide.test.ts` attaches Ortiz-Laurel and Cowell bearing rows at `force: 700, rise: 18` to a harness horse walk and verifies positive compiled duration.
