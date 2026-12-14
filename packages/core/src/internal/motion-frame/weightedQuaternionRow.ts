import type { IAutoMovieQuaternion } from "@automovie/interface";

/** A quaternion observation weighted for the singular-value decomposition. */
export function weightedQuaternionRow(
  { x, y, z, w }: IAutoMovieQuaternion,
  share: number,
): number[] {
  const scale: number = Math.sqrt(share);
  return [scale * x, scale * y, scale * z, scale * w];
}
