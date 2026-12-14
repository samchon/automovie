import type { IAutoMovieSubjectBox } from "@automovie/interface";

/**
 * Farthest of the box's eight corners from the model origin.
 */
export function originRadius(extent: IAutoMovieSubjectBox): number {
  let radius: number = 0;
  for (const x of [extent.min.x, extent.max.x])
    for (const y of [extent.min.y, extent.max.y])
      for (const z of [extent.min.z, extent.max.z])
        radius = Math.max(radius, Math.hypot(x, y, z));
  return radius;
}
