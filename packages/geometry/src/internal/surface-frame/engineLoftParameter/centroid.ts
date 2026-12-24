import { planarCentroid } from "../../planar-area/planarCentroid";

/**
 * Area centroid `[x, z]` of a simple closed polygon in millimetres.
 *
 * A polygon without area falls back to the vertex mean.
 */
export function centroid(
  polygon: readonly (readonly [number, number])[],
): [number, number] {
  const [x, z]: [number, number, number] = planarCentroid(polygon, 0, 1);
  return [x, z];
}
