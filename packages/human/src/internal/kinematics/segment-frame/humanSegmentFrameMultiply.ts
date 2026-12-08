import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/** Matrix product. */
export function humanSegmentFrameMultiply(
  a: AutoMovieMatrix3Tuple,
  b: AutoMovieMatrix3Tuple,
): AutoMovieMatrix3Tuple {
  function row(i: number): AutoMovieVector3Tuple {
    return [0, 1, 2].map(
      (j: number): number =>
        a[i]![0] * b[0][j]! + a[i]![1] * b[1][j]! + a[i]![2] * b[2][j]!,
    ) as AutoMovieVector3Tuple;
  }
  return [row(0), row(1), row(2)];
}
