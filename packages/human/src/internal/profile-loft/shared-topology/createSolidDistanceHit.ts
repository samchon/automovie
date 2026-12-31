import type { ISolidDistanceHit } from "./ISolidDistanceHit";

/** Create a reusable zero-allocation hit scratch buffer. */
export function createSolidDistanceHit(): ISolidDistanceHit {
  return { sd: Infinity, dist2: Infinity, cx: 0, cy: 0, cz: 0, nx: 0, ny: 0, nz: 1, station: 0, share: 0 };
}
