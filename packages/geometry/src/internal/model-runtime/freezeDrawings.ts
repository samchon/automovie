import type { IAutoMovieModelPart } from "@automovie/interface";

import { freezeData } from "./freezeData";

/**
 * Freeze the drawings of parts and tell which of them every reader can hold.
 *
 * Each number of a drawing is visited, so whoever keeps the parts asks this once. A drawing with
 * a typed array cannot be frozen and is not among the answer.
 */
export function freezeDrawings(
  parts: readonly IAutoMovieModelPart[],
): ReadonlySet<IAutoMovieModelPart["geometry"]> {
  const frozen: Set<IAutoMovieModelPart["geometry"]> = new Set();
  for (const { geometry } of parts)
    if (!frozen.has(geometry) && freezeData(geometry)) frozen.add(geometry);
  return frozen;
}
