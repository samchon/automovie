/**
 * How far a point lies on the way to the border of a quarter of an ellipse for each pair of
 * neighbouring half-axes: 0 in the middle, 1 at the border.
 *
 * A half-axis of 0 leaves no room on its side. The bound of that coordinate keeps the point
 * there, so it counts for nothing here.
 *
 * @param half Least and greatest first value, then least and greatest second one.
 */
export function swingBorder(half: readonly [number, number, number, number], x: number, y: number): readonly [x: number, y: number, size: number] {
  const [a, b] = [x >= 0 ? half[1] : -half[0], y >= 0 ? half[3] : -half[2]];
  const [first, second] = [a > 0 ? x / a : 0, b > 0 ? y / b : 0];
  return [first, second, Math.hypot(first, second)];
}
