import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Point of a strip column at w from its control rows. */
export function humanBodyStripPoint(
  rows: readonly AutoMovieVector3Tuple[],
  w: number,
): AutoMovieVector3Tuple {
  const n: number = rows.length;
  const spans: number = n - 3;
  const x: number = Math.min(1, Math.max(0, w)) * spans;
  const span: number = Math.min(spans - 1, Math.floor(x));
  function knot(j: number): number {
    return Math.min(spans, Math.max(0, j - 3));
  }

  // The basis functions of the span by the triangular recurrence
  // (Piegl and Tiller, The NURBS Book, A2.2) on the clamped uniform
  // knots in knot units; the span `knot(s) <= x < knot(s + 1)` is s.
  const s: number = span + 3;
  const N: number[] = [1, 0, 0, 0];
  const left: number[] = [0, 0, 0, 0];
  const right: number[] = [0, 0, 0, 0];
  for (let j: number = 1; j <= 3; j++) {
    left[j] = x - knot(s + 1 - j);
    right[j] = knot(s + j) - x;
    let saved: number = 0;
    for (let r: number = 0; r < j; r++) {
      const temp: number = N[r]! / (right[r + 1]! + left[j - r]!);
      N[r] = saved + right[r + 1]! * temp;
      saved = left[j - r]! * temp;
    }
    N[j] = saved;
  }
  let out: AutoMovieVector3Tuple = [0, 0, 0];
  N.forEach((weight: number, r: number): void => {
    out = AutoMovieGeometrySolidVector.sum(out, AutoMovieGeometrySolidVector.scale(rows[span + r]!, weight));
  });
  return out;
}
