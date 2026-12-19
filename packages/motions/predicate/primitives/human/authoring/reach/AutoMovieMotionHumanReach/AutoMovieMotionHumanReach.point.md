# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.point

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a pointing index finger aligned with a target out of contact and its relaxation; the Motion compiler aims the finger and follows a moving target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and returns only the `reachPoint` operation record containing the caller's props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.point: Motion primitive. It declares a pointing index finger aligned with a target out of contact and its relaxation; the Motion compiler aims the finger and follows a moving target. The public SDK test `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` ("reach point keeps the hand and the aimed target") exercises `AutoMovieMotionHumanReach.point` directly and asserts that reach point keeps the hand and the aimed target.
