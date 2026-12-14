import { AutoMovieCoreMotionSampling } from "@automovie/core";

/** Clamped quintic smootherstep shaping the breast projection's attachment share. */
export const humanF1BreastProjectionSmoother: (u: number) => number =
  AutoMovieCoreMotionSampling.prepareMinimumJerk().share;
