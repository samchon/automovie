# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.jaw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed stand declaration opening, chewing or yawning the jaw, with a jaw-axis chew shake over an authored entry hold; the compiler fits the jaw motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects literal 3, 15 or 35 degree openings by action and declares the chew as a jaw shake over the hold window at the cited 47.1 chews per minute; AutoMovieMotionCompiler.leggedPose times the hold, so the primitive reads no phase length and samples nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineFace.jaw: Returns a keyed stand declaration opening, chewing or yawning the jaw, with a jaw-axis chew shake over an authored entry hold; the compiler fits the jaw motion. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine face %s compiles its authored expression", row `jaw-chew`) exercises `AutoMovieMotionEquineFace.jaw` directly and asserts that equine face jaw-chew compiles its authored expression. The test "equine face jaw chews over the compiler's hold" in the same file asserts that the chew shakes the jaw over the hold and reads the act's clock exactly as often as a held-open jaw.
