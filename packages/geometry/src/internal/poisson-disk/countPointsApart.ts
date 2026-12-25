/**
 * Upper bound of the points that a rectangle holds a distance apart.
 *
 * A convex region of area `A` and perimeter `P` holds at most
 * `2 A / (sqrt(3) d^2) + P / (2 d) + 1` points at least `d` apart (Oler, "An
 * inequality in the geometry of numbers", Acta Mathematica 105, 1961). A random
 * filling stops at about six tenths of the first term.
 */
export function countPointsApart(
  width: number,
  depth: number,
  distance: number,
): number {
  const x: number = width / distance;
  const y: number = depth / distance;
  return Math.floor((2 / Math.sqrt(3)) * x * y + x + y + 1);
}
