# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.bow

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.bow

Motion primitive. It returns the declaration `IAutoMovieMotionHumanPartTrunkLean` for a bow: a `trunkLean` straight ahead (heading azimuth 0) shared by the hips alone. When backward travel is present, the shift is the backward travel taken negative. Otherwise the shift stays absent.

The hip angles that pitch the trunk and hold the plants are computed by the compiler's `packages/motions/src/internal/trunk-authoring/prepareAuthoredHumanTrunkLean.ts#prepareAuthoredHumanTrunkLean`.
