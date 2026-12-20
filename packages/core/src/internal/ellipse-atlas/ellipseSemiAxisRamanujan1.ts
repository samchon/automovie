import { AutoMovieGeometryPolynomialRootsOperations } from "@automovie/geometry";
const quadraticRoots = AutoMovieGeometryPolynomialRootsOperations.quadraticRoots;

/**
 * The other semi-axis of an ellipse of a given perimeter, in closed form from
 * Ramanujan's first formula, which {@link ellipsePerimeterRamanujan1} computes.
 *
 * With `k = length / pi`, squaring `3 (a + b) - k = sqrt((3a + b)(a + 3b))`
 * leaves `6a^2 + (8b - 6k) a + (6b^2 - 6kb + k^2) = 0`. The greater root keeps
 * the square root's sign; the lesser belongs to its negative.
 *
 * @throws {Error} If the perimeter is shorter than that of the flat ellipse on
 *   `semiAxis` alone, or an input is no length.
 */
export function ellipseSemiAxisRamanujan1(
  length: number,
  semiAxis: number,
): number {
  if (
    !(length > 0 && length < Infinity && semiAxis >= 0 && semiAxis < Infinity)
  )
    throw new Error("An ellipse needs a positive perimeter and a semi-axis.");
  const k: number = length / Math.PI;
  // In units of k, so no square leaves the binary64 range.
  const b: number = semiAxis / k;
  const other: number = Math.max(
    ...quadraticRoots(6, 8 * b - 6, 6 * b * b - 6 * b + 1),
  );
  if (!(other >= 0))
    throw new Error(
      `No ellipse with a semi-axis of ${semiAxis} has a perimeter of ${length}.`,
    );
  return other * k;
}
