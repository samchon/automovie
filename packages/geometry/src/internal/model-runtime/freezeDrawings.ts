import type { IAutoMovieModelPart } from "@automovie/interface";

import { freezeData } from "./freezeData";

/**
 * Freeze the drawings of parts and tell which of them every reader can hold, with their meshes.
 *
 * Each number of a drawing is visited, so whoever keeps the parts asks this once. A drawing with
 * a typed array cannot be frozen and is not among the answer.
 */
export function freezeDrawings(
  parts: readonly IAutoMovieModelPart[],
): ReadonlySet<object> {
  const frozen: Set<object> = new Set();
  for (const { geometry } of parts) {
    if (frozen.has(geometry) || !freezeData(geometry)) continue;
    frozen.add(geometry);
    if (geometry.type === "mesh") frozen.add(geometry.mesh);
  }
  return frozen;
}
