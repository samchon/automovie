# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.fly

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares carrying the body through the air along a route as a fly operation with the authored world route, window and landing for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It emits the literal fly operation from props unchanged without helper calls or trajectory arithmetic; the compiler plans the airborne path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.fly declares: It declares carrying the body through the air along a route as a fly operation with the authored world route, window and landing for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("fly carries the root along the authored route and refuses a route with one point") verifies AutoMovieMotionHumanBase.fly through AutoMovieMotionCompiler.human: the root follows the authored route to its end, the land option finishes standing, the motion repeats deterministically with continuous finite in-range posture, and a one-point route is refused on the route axis.
