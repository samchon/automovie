import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";

/** Give each cell of two lists the greater miss of both. A cell between them has none. */
export function joinCells(one: ICells, other: ICells): ICells {
  const first: number = Math.min(one.first, other.first);
  const end: number = Math.max(
    one.first + one.weights.length,
    other.first + other.weights.length,
  );
  const weights: Float64Array = new Float64Array(end - first);
  for (const cells of [one, other])
    for (const [index, weight] of cells.weights.entries()) {
      const cell: number = cells.first - first + index;
      weights[cell] = Math.max(weights[cell]!, weight);
    }
  return { first, weights };
}

type ICells = AutoMovieKinematicsBaseChecking.ICells;
