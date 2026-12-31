import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanPatchDeviation } from "./humanPatchDeviation";

/**
 * Bound the drawing error on the shared dyadic grid without materializing
 * a second, disconnected mesh. On reparameterizing a square of width h,
 * each second derivative has a factor h². Its remaining control vectors
 * are convex combinations of the original derivative controls.
 */
export function boundHumanPatchDeviation(net: readonly AutoMovieVector3Tuple[], depth: number): number {
  let uu = 0;
  let vv = 0;
  let uv = 0;
  const square = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, c: AutoMovieVector3Tuple, d: AutoMovieVector3Tuple): number => {
    const x = (d[0] - c[0]) - (b[0] - a[0]);
    const y = (d[1] - c[1]) - (b[1] - a[1]);
    const z = (d[2] - c[2]) - (b[2] - a[2]);
    return x * x + y * y + z * z;
  };
  for (let i = 0; i < 16; ++i) {
    if (i % 4 < 2) uu = Math.max(uu, square(net[i]!, net[i + 1]!, net[i + 1]!, net[i + 2]!));
    if (i < 8) vv = Math.max(vv, square(net[i]!, net[i + 4]!, net[i + 4]!, net[i + 8]!));
    if (i < 12 && i % 4 < 3) uv = Math.max(uv, square(net[i]!, net[i + 1]!, net[i + 4]!, net[i + 5]!));
  }
  let error: number = humanPatchDeviation(Math.sqrt(uu), Math.sqrt(vv), Math.sqrt(uv));
  for (let i: number = 0; i < depth; ++i) error /= 4;
  return error;
}
