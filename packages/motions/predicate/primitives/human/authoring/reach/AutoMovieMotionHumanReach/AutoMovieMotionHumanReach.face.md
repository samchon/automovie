# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.face

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachFace` operation for touching, covering or wiping a face region, drinking, or holding a screen to an ear; the Motion compiler solves the hand, prop and head pose.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only creates the literal `{ type: "reachFace", props }` declaration from the given props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.face` keeps its promise: Motion primitive. It returns the `reachFace` operation for touching, covering or wiping a face region, drinking, or holding a screen to an ear; the Motion compiler solves the hand, prop and head pose. The SDK test coverage in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (reach-face-cover-forehead) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
