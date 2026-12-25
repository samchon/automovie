import type { ISolidSize } from "./ISolidSize";

/**
 * The greatest length of a vector that a map gives to a point of a solid.
 *
 * @param size Greatest length that the matrix of the map gives a unit vector, or more.
 */
export function longestImage(
  { points, radius, disc }: ISolidSize,
  map: Float64Array,
  size: number,
): number {
  let most: number = 0;
  for (let at: number = 0; at < points.length; at += 3) {
    const [x, y, z] = [points[at]!, points[at + 1]!, points[at + 2]!];
    const [a, b, c] = [
      map[0]! * x + map[1]! * y + map[2]! * z + map[3]!,
      map[4]! * x + map[5]! * y + map[6]! * z + map[7]!,
      map[8]! * x + map[9]! * y + map[10]! * z + map[11]!,
    ];
    most = Math.max(most, a * a + b * b + c * c);
  }
  return Math.sqrt(most) + size * (radius + (disc?.radius ?? 0));
}
