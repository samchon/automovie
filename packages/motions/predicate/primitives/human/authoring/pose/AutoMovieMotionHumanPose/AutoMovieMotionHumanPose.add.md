# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.add

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartAdd declaration { type: "add", props }; the Motion compiler's add operation applies the added clinical angles over the window when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.add wraps the caller's angles and instants under the add tag; it computes no angle blending, ramp or skill draw.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"add declares additive joint angles, admits in a program and refuses preparation as service"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts` verifies `AutoMovieMotionHumanPose.add` admits through `AutoMovieCompiler.motion.program` and asserts `motion.prepare` refuses it as `service`; the refusal assertion currently fails because `motion.prepare` now prepares additive joint tracks and returns `success: true`.
