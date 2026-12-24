import { AutoMovieGeometryBernsteinAlgebra64 } from "@automovie/geometry";

/** Control values of the dot product of two vectors whose components are polynomials. */
export function dotControls(
  a: readonly (readonly number[])[],
  b: readonly (readonly number[])[],
): readonly number[] {
  let sum: readonly number[] = [0];
  for (const [index, one] of a.entries())
    sum =
      AutoMovieGeometryBernsteinAlgebra64.addS(sum, AutoMovieGeometryBernsteinAlgebra64.product(one, b[index]!));
  return sum;
}
