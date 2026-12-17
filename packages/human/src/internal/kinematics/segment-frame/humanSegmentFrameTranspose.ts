import type { AutoMovieMatrix3Tuple } from "@automovie/interface";

/** Transpose. */
export function humanSegmentFrameTranspose(
  m: AutoMovieMatrix3Tuple,
): AutoMovieMatrix3Tuple {
  return [
    [m[0][0], m[1][0], m[2][0]],
    [m[0][1], m[1][1], m[2][1]],
    [m[0][2], m[1][2], m[2][2]],
  ];
}
