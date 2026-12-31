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
  const m0: number = map[0]!;
  const m1: number = map[1]!;
  const m2: number = map[2]!;
  const m3: number = map[3]!;
  const m4: number = map[4]!;
  const m5: number = map[5]!;
  const m6: number = map[6]!;
  const m7: number = map[7]!;
  const m8: number = map[8]!;
  const m9: number = map[9]!;
  const m10: number = map[10]!;
  const m11: number = map[11]!;
  const nCoords: number = points.length;
  let most: number = 0;
  if (nCoords === 3) {
    const x: number = points[0]!;
    const y: number = points[1]!;
    const z: number = points[2]!;
    const a: number = m0 * x + m1 * y + m2 * z + m3;
    const b: number = m4 * x + m5 * y + m6 * z + m7;
    const c: number = m8 * x + m9 * y + m10 * z + m11;
    const sq: number = a * a + b * b + c * c;
    if (sq > most) most = sq;
  } else if (nCoords === 6) {
    let x: number = points[0]!;
    let y: number = points[1]!;
    let z: number = points[2]!;
    let a: number = m0 * x + m1 * y + m2 * z + m3;
    let b: number = m4 * x + m5 * y + m6 * z + m7;
    let c: number = m8 * x + m9 * y + m10 * z + m11;
    let sq: number = a * a + b * b + c * c;
    if (sq > most) most = sq;
    x = points[3]!;
    y = points[4]!;
    z = points[5]!;
    a = m0 * x + m1 * y + m2 * z + m3;
    b = m4 * x + m5 * y + m6 * z + m7;
    c = m8 * x + m9 * y + m10 * z + m11;
    sq = a * a + b * b + c * c;
    if (sq > most) most = sq;
  } else {
    for (let at: number = 0; at < nCoords; at += 3) {
      const x: number = points[at]!;
      const y: number = points[at + 1]!;
      const z: number = points[at + 2]!;
      const a: number = m0 * x + m1 * y + m2 * z + m3;
      const b: number = m4 * x + m5 * y + m6 * z + m7;
      const c: number = m8 * x + m9 * y + m10 * z + m11;
      const sq: number = a * a + b * b + c * c;
      if (sq > most) most = sq;
    }
  }
  return Math.sqrt(most) + size * (radius + (disc?.radius ?? 0));
}
