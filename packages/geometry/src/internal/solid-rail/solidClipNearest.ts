import * as AutoMovieGeometrySegmentGeometryOperations from "../../operations/AutoMovieGeometrySegmentGeometryOperations";
const segmentShare = AutoMovieGeometrySegmentGeometryOperations.segmentShare;

/** Find the point of segment `a`-`b` nearest `x`, in any dimension. */
export function solidClipNearest(
  a: readonly number[],
  b: readonly number[],
  x: readonly number[],
): number[] {
  const d: number[] = b.map((y: number, i: number): number => y - a[i]!);
  const t: number = segmentShare(
    d.reduce(
      (sum: number, y: number, i: number): number =>
        sum + y * (x[i]! - a[i]!),
      0,
    ),
    d.reduce((sum: number, y: number): number => sum + y * y, 0),
  );
  return a.map((y: number, i: number): number => y + t * d[i]!);
}
