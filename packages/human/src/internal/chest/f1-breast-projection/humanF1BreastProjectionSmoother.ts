import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/** Clamped quintic smootherstep shaping the breast projection's attachment share. */
export const humanF1BreastProjectionSmoother: (u: number) => number =
  AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
