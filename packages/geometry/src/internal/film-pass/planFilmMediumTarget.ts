import type { IAutoMovieFilmPassPlan } from "@automovie/interface";

/** The target the participating medium is marched into at a raster. */
export function planFilmMediumTarget(
  width: number,
  height: number,
): IAutoMovieFilmPassPlan.ITarget {
  return { name: "medium", width, height, format: "rgba16f", depth: null };
}
