import { planarCentroid } from "../../planar-area/planarCentroid";

/**
 * Area centroid `[x, z]` of a simple closed polygon in millimetres.
 *
 * A twice-area up to 1e-9 squared units falls back to the vertex mean.
 */
export function centroid(
  polygon: readonly (readonly [number, number])[],
): [number, number] {
  const [x, z]: [number, number, number] = planarCentroid(polygon, 0, 1, 1e-9);
  return [x, z];
}
