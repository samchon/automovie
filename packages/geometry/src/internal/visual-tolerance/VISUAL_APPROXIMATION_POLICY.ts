import type { IAutoMovieVisualApproximationPolicy } from "@automovie/interface";

/** The largest visible errors an approximation may add to the final output. */
export const VISUAL_APPROXIMATION_POLICY: IAutoMovieVisualApproximationPolicy =
  Object.freeze({
    maxRotationDegrees: 0.5,
    maxRelativePosition: 0.005,
    maxRelativeSize: 0.005,
  });
