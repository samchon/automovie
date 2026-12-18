import type { IAutoMovieFilmPassPlan } from "@automovie/interface";

/** The two 32-bit float sums the sub-frame samples ping-pong between. */
export function planFilmSampleTargets(
  width: number,
  height: number,
): [IAutoMovieFilmPassPlan.ITarget, IAutoMovieFilmPassPlan.ITarget] {
  const sum: IAutoMovieFilmPassPlan.ITarget = {
    name: "sampleSum",
    width,
    height,
    format: "rgba32f",
    depth: null,
  };
  return [sum, sum];
}
