# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.slip

## @evidence ../../../../../../src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.slip

Motion primitive. It declares sliding down an incline on both soles. It calls `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.slide` with `part` set to `soles`, which wraps the plane, friction coefficient and window in a body support through `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.glide`. The resulting IAutoMovieMotionHumanPartGlide uses body support, currently refused by `src/internal/surface-glide/prepareBaseGlide.ts#prepareBaseGlide`. No stopping distance is computed.
