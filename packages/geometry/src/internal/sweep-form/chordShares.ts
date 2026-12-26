import type { IAutoMovieVector3 } from "@automovie/interface";

import { length, subtract } from "../vectors/vector3";

/** Read chord-length shares of the spine points, in authored order. */
export function chordShares(points: IAutoMovieVector3[]): number[] {
  if (points.length <= 2)
    return points.map((_: IAutoMovieVector3, k: number): number => k);
  const shares: number[] = [0];
  let total: number = 0;
  for (let i: number = 1; i < points.length; ++i) {
    const d: number = length(subtract(points[i]!, points[i - 1]!));
    total += d;
    shares.push(total);
  }
  for (let k: number = 1; k < shares.length - 1; ++k)
    shares[k] = shares[k]! / total;
  shares[shares.length - 1] = 1;
  return shares;
}
