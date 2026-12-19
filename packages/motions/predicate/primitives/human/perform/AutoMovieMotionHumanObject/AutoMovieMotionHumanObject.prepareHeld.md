# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareHeld

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It hands the two hands' fixed offsets to the compiler entry point `AutoMovieMotionObjectCompiler.held` and returns the reader it prepares. That reader gives the world frame of a prop held in two hands from the two displayed grip frames.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanObject.prepareHeld only forwards the offsets to `AutoMovieMotionObjectCompiler.held`; the two-hand fit runs in the compiler's grip service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.prepareHeld places a prop held in two hands with its grip points centred on the hands' midpoint and its grips' spacing kept, and carries it as the hands move. The public SDK test "object prepareHeld centres the prop between the two hands and carries it as they move" in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts` checks this on the film's refinement grid. It uses a prop whose grips lie 0.2 m to either side of its origin. The prop sits level between hands 0.4 m apart and follows them 1 m forward. When the hands spread to 1 m apart, it stays level and centred on their midpoint.
