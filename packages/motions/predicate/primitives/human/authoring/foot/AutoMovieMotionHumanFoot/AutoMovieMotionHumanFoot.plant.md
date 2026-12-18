# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant

## @evidence ../../../../../../src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant

Motion primitive. It declares a planted foot: it returns an `IAutoMovieMotionHumanPartFootPlant` with the tag `footPlant` and the caller's `props` unchanged. The context overload passes the supplied phases and props directly to that same prepareFootPlant service and returns its prepared part result. The motion compiler resolves where the sole bears, the turns about that point and any pressing: `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` dispatches `footPlant` to `packages/motions/src/internal/motion-compiler/support/prepareFootPlant.ts#prepareFootPlant`.
