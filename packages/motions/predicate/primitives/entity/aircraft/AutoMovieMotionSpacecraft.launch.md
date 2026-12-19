# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.launch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring an ascent course from the pad with stages and pitch-over; the compiler plans the launch trajectory.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored course object into a literal ascent command, performing no pad, thrust or attitude calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionSpacecraft.launch: Returns an entity movement declaring an ascent course from the pad with stages and pitch-over; the compiler plans the launch trajectory. The public SDK test `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.test.ts` ("launch climbs from the pad through its staged thrust") exercises `AutoMovieMotionSpacecraft.launch` directly and asserts that launch climbs from the pad through its staged thrust.
