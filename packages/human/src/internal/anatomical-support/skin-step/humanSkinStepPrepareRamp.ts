import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
/** Blend a signed skin coordinate across the interval from -1 to 1. */
export function humanSkinStepPrepareRamp(): (x: number) => number {
  const smoother: (ratio: number) => number =
    AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;
  return (x: number): number => smoother((x + 1) / 2);
}
