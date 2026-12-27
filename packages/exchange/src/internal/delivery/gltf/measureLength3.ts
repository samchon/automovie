import { AutoMovieGeometryMath } from "@automovie/geometry";

const LOW: number = AutoMovieGeometryMath.pow(2, -511);
const HIGH: number = AutoMovieGeometryMath.pow(2, 510);

/**
 * Length of a vector without an avoidable overflow or underflow.
 *
 * With the largest component from 2^-511 to 2^510, its square is a normal binary64
 * number and three such squares stay below 2^1022. A smaller component whose square
 * underflows is below the last place of the sum. Outside that range the values are
 * divided by the largest one first.
 */
export function measureLength3(x: number, y: number, z: number): number {
  const largest: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  if (largest >= LOW && largest <= HIGH)
    return Math.sqrt(x * x + y * y + z * z);
  // Zero, overflow and NaN are their own length.
  const scalable: boolean = largest > 0 && largest < Infinity;
  if (!scalable) return largest;
  const a: number = x / largest;
  const b: number = y / largest;
  const c: number = z / largest;
  return largest * Math.sqrt(a * a + b * b + c * c);
}
