/** The greatest distance of a packed point from the origin, in the unit of the points. */
export function farthestPoint(points: ArrayLike<number>): number {
  let square: number = 0;
  for (let at: number = 0; at < points.length; at += 3) {
    const x: number = points[at]!;
    const y: number = points[at + 1]!;
    const z: number = points[at + 2]!;
    square = Math.max(square, x * x + y * y + z * z);
  }
  return Math.sqrt(square);
}
