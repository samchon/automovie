import { faceDistance2 } from "./faceDistance2";
import { segmentDistance2 } from "./segmentDistance2";

/**
 * Squared distance between two triangles that do not cross.
 */
export function triangleDistance2(a: Float64Array, b: Float64Array): number {
  let least: number = Infinity;
  for (let i: number = 0; i < 3; ++i)
    for (let j: number = 0; j < 3; ++j)
      least = Math.min(
        least,
        segmentDistance2(
          a,
          i * 3,
          ((i + 1) % 3) * 3,
          b,
          j * 3,
          ((j + 1) % 3) * 3,
        ),
      );
  for (let corner: number = 0; corner < 3; ++corner) {
    least = Math.min(least, faceDistance2(a, corner * 3, b));
    least = Math.min(least, faceDistance2(b, corner * 3, a));
  }
  return least;
}
