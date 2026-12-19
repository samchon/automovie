# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartPoseKeys root-channel declaration or prepares it through src/internal/motion-compiler/composition/preparePoseRoot.ts#preparePoseRoot; the Motion compiler fits the rigid root and attitude path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.root emits only the root-channel poseKeys declaration for composition or delegates the prepared form to the Motion compiler's preparePoseRoot service; no interpolation or velocity check happens here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.root declares: Prepares a root-only keyed trajectory over a phase clock in world or performer frame with optional start velocity. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("keys and root hold authored values at their instants and stay deterministic") calls root with world keys, compiles and evaluates the motion, checks root y and z values at start and end, checks a start velocity shifts the early root forward, and checks missing keys and duplicate key times refuse with parameter findings at keys and keys[1].time.
