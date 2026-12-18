# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.slide

## @evidence ../../../../../../src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.slide

Motion primitive. It declares a friction slide on a body part by calling `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.glide` with the given velocity, friction and window as a `body` support. The returned IAutoMovieMotionHumanPartGlide requests body support. The compiler currently refuses that support in `src/internal/surface-glide/prepareBaseGlide.ts#prepareBaseGlide` before fitting a slide.
