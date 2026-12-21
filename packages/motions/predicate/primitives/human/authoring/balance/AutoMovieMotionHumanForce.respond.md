# src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.respond

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares an absorb, step, or drawn response to an external impulse or push; the Motion compiler solves the recovery motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the caller's props directly in the literal response operation without evaluating impulse dynamics or balance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"respond declares absorb, step and drawn outcomes with impulse or push inputs"` in `packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.test.ts` constructs `AutoMovieMotionHumanForce.respond` for `absorb`, `step`, and `drawn` outcomes and checks their operation type before admitting through `AutoMovieCompiler.motion.program`. The test currently fails because `respond` emits `type: "answerForce"` while the test asserts `"forceRespond"`.
