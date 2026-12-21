# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.driveTool

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held tool seated in a contact and turned with axial clearance; the Motion compiler solves the mating, turn and withdrawal while keeping the tool.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `gripDriveTool` operation built from props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts` ("driveTool declares tool-to-fastener mating, turn angle and clearance on the compiler program") verifies declaration structure and `compiler.motion.program(...)` admission for `AutoMovieMotionHumanGrip.driveTool`, and passes on HEAD. Full playback and refusal verification of seated tool rotation and wrist clearance remains pending.
