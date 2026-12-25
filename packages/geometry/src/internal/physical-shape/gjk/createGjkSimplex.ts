import type { IGjkSimplex } from "./IGjkSimplex";

/** Create an empty simplex. */
export function createGjkSimplex(): IGjkSimplex {
  return {
    points: new Float64Array(12),
    count: 0,
    closestX: 0,
    closestY: 0,
    closestZ: 0,
    kept: new Int8Array(3),
    keptCount: 0,
    weights: new Float64Array(3),
    staged: new Float64Array(12),
    bestKept: new Int8Array(3),
    bestWeights: new Float64Array(3),
  };
}
