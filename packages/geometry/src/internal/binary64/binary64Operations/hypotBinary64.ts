import { powerOfTwo } from "./powerOfTwo";

/** Greatest components whose squares keep all their bits and add up within the range. */
const LEAST: number = powerOfTwo(-450);
const MOST: number = powerOfTwo(500);
const UP: number = powerOfTwo(600);
const DOWN: number = powerOfTwo(-600);

/**
 * Measure the length of two to four components identically on every IEEE 754 binary64
 * host.
 *
 * ECMAScript leaves `Math.hypot` to each host, and hosts differ in its last bits. This
 * is the exactly rounded square root of the sum of squares, whose error is below three
 * units in the last place. Where the square of the greatest component could overflow or
 * vanish, all are first scaled by a power of two, which rounds nothing that counts. Only
 * a length beyond the range is `Infinity`.
 *
 * @reference [LAPACK](https://github.com/Reference-LAPACK/lapack): scaling by the greatest component
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): scaling by 2^600 and special cases
 * @returns The length, `Infinity` where any component is infinite, else NaN where any
 *   is NaN.
 */
export function hypotBinary64(
  x: number,
  y: number,
  z: number = 0,
  w: number = 0,
): number {
  const a: number = Math.abs(x), b: number = Math.abs(y), c: number = Math.abs(z);
  if (w === 0 && typeof z === "number") {
    const largest: number = Math.max(a, b, c);
    if (largest > LEAST && largest < MOST)
      return Math.sqrt(x * x + y * y + z * z);
    if (largest === 0) return 0;
  }
  const d: number = Math.abs(w);
  const greatest: number = Math.max(a, b, c, d);
  if (greatest > LEAST && greatest < MOST)
    return Math.sqrt(x * x + y * y + (z * z + w * w));
  if (greatest === 0) return 0;
  if (a === Infinity || b === Infinity || c === Infinity || d === Infinity)
    return Infinity;
  const scale: number = greatest < 1 ? UP : DOWN;
  const sx: number = x * scale;
  const sy: number = y * scale;
  const sz: number = z * scale;
  const sw: number = w * scale;
  return Math.sqrt(sx * sx + sy * sy + (sz * sz + sw * sw)) / scale;
}
