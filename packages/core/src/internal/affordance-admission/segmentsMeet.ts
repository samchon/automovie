import { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Whether the closed XZ segments `ab` and `cd` share a point.
 */
export function segmentsMeet(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
): boolean {
  function side(
    p: IAutoMovieVector3,
    q: IAutoMovieVector3,
    r: IAutoMovieVector3,
  ): number {
    return Math.sign((q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x));
  }
  function within(
    p: IAutoMovieVector3,
    q: IAutoMovieVector3,
    r: IAutoMovieVector3,
  ): boolean {
    return (
      Math.min(p.x, q.x) <= r.x &&
      r.x <= Math.max(p.x, q.x) &&
      Math.min(p.z, q.z) <= r.z &&
      r.z <= Math.max(p.z, q.z)
    );
  }
  const d1: number = side(c, d, a);
  const d2: number = side(c, d, b);
  const d3: number = side(a, b, c);
  const d4: number = side(a, b, d);
  if (d1 * d2 < 0 && d3 * d4 < 0) return true;
  return (
    (d1 === 0 && within(c, d, a)) ||
    (d2 === 0 && within(c, d, b)) ||
    (d3 === 0 && within(a, b, c)) ||
    (d4 === 0 && within(a, b, d))
  );
}
