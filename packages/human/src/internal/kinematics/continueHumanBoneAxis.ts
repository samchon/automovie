import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Extend the axis from the first bone point by a distance past the second. */
export function continueHumanBoneAxis(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  length: number,
): AutoMovieVector3Tuple {
  const d: number = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  return [
    b[0] + ((b[0] - a[0]) * length) / d,
    b[1] + ((b[1] - a[1]) * length) / d,
    b[2] + ((b[2] - a[2]) * length) / d,
  ];
}
