import { extremeScale } from "./extremeScale";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Measure Euclidean distance between two positions in the same frame and
 * unit.
 *
 * Use the same component subtraction and norm as measuring their
 * displacement. Large component differences or a true length outside the
 * finite range can produce a nonfinite result.
 */
export function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const x: number = a.x - b.x;
  const y: number = a.y - b.y;
  const z: number = a.z - b.z;
  const squared: number = x * x + y * y + z * z;
  if (squared >= 2 ** -1000 && squared <= 2 ** 1000)
    return Math.sqrt(squared);
  const largest: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  return extremeScale(largest) === 0
    ? Math.sqrt(squared)
    : Math.hypot(x, y, z);
}
