# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.add

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartAdd declaration { type: "add", props }; the Motion compiler's add operation applies the added clinical angles over the window when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.add wraps the caller's angles and instants under the add tag; it computes no angle blending, ramp or skill draw.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.add adds clinical joint angles over what the body already does. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("add raises the wrist by the requested clinical flexion and abduction over the window while the body holds") compiles an add of [25, -10, 0] to the left wrist over a 0.5 s raise and a 0.5 s hold and asserts at 0.75 s the wrist's flexion is its entered value plus 25 and its abduction its entered value minus 10, within 1e-6 degrees, while the right wrist and the root keep their entered values. "add flexes the ankle by the requested clinical angle while the body holds" asserts an add of 8 degrees to the left ankle reads its entered flexion plus 8 at 0.75 s.
