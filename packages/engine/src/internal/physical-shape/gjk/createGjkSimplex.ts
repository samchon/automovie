import type { IGjkSimplex } from "./IGjkSimplex";

/** Create an empty simplex, with proof storage when `certify` is set. */
export function createGjkSimplex(certify: boolean = false): IGjkSimplex {
  return {
    points: new Float64Array(12),
    count: 0,
    sources: [],
    proof: certify
      ? {
          pairs: [],
          staged: [],
          weights: new Float64Array(3),
          bestWeights: new Float64Array(3),
        }
      : undefined,
    closestX: 0,
    closestY: 0,
    closestZ: 0,
    kept: new Int8Array(3),
    keptCount: 0,
    staged: new Float64Array(12),
    stagedSources: [],
    bestKept: new Int8Array(3),
  };
}
