import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** Rotate the two measured axes in the basal plane, returning millimetres forward and lateral. */
export function prepareHumanNostrilDrop(turned: number) {
  const along = AutoMovieGeometryMath.cos(turned);
  const across = AutoMovieGeometryMath.sin(turned);
  return ([x, y]: AutoMovieVector2Tuple, length: number, breadth: number): AutoMovieVector2Tuple => {
    const major = length / 2 * x;
    const minor = breadth / 2 * y;
    return [major * along + minor * across, minor * along - major * across];
  };
}
