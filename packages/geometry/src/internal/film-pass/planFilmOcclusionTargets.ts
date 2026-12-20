import type { IAutoMovieFilmPassPlan } from "@automovie/interface";

/**
 * The occlusion pass's targets at a raster: the normal prepass with its depth
 * texture, the raw visibility and the blurred visibility.
 */
export function planFilmOcclusionTargets(
  width: number,
  height: number,
): [
  IAutoMovieFilmPassPlan.ITarget,
  IAutoMovieFilmPassPlan.ITarget,
  IAutoMovieFilmPassPlan.ITarget,
] {
  return [
    {
      name: "occlusionNormal",
      width,
      height,
      format: "rgba16f",
      depth: "texture",
    },
    { name: "occlusionRaw", width, height, format: "rgba16f", depth: null },
    {
      name: "occlusionVisibility",
      width,
      height,
      format: "rgba16f",
      depth: null,
    },
  ];
}
