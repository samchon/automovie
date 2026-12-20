import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * A local vector scaled along the unit `a` by `along` and along the unit `b`, square to `a`, by `across`; the third direction kept.
 * Equal ratios of one return the vector itself.
 */
export function humanSegmentScalingSpread(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  along: number,
  across: number,
): (
  p: AutoMovieVector3Tuple,
) => AutoMovieVector3Tuple {
  if (
    !(along > 0 &&
    across > 0 &&
    Number.isFinite(along) &&
    Number.isFinite(across))
  )
    throw new Error("segment scaling ratios must be positive and finite");
  if (!(
    Math.abs(AutoMovieGeometrySolidVector.dot(a, a) - 1) <= 1e-9 &&
    Math.abs(AutoMovieGeometrySolidVector.dot(b, b) - 1) <= 1e-9 &&
    Math.abs(AutoMovieGeometrySolidVector.dot(a, b)) <= 1e-9
  ))
    throw new Error("segment scaling axes must be unit and square");
  return (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    if (along === 1 && across === 1) return p;
    const [pa, pb]: number[] = [
      AutoMovieGeometrySolidVector.dot(p, a),
      AutoMovieGeometrySolidVector.dot(p, b),
    ];
    return [0, 1, 2].map(
      (c: number): number => p[c]! + (along - 1) * pa! * a[c]! + (across - 1) * pb! * b[c]!,
    ) as AutoMovieVector3Tuple;
  };
}
