import { closestPackedSegments } from "../segment-geometry/closestPackedSegments";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";

/** The shares and weights the distances are read without. */
const UNREAD: Float64Array = new Float64Array(3);

/**
 * Squared distance between two triangles that do not cross: the least over
 * their nine edge pairs and each corner against the other triangle.
 */
export function triangleDistance2(a: Float64Array, b: Float64Array): number {
  let least: number = Infinity;
  for (let i: number = 0; i < 3; ++i)
    for (let j: number = 0; j < 3; ++j)
      least = Math.min(
        least,
        closestPackedSegments(
          a,
          i * 3,
          ((i + 1) % 3) * 3,
          b,
          j * 3,
          ((j + 1) % 3) * 3,
          UNREAD,
        ),
      );
  for (let corner: number = 0; corner < 9; corner += 3) {
    least = Math.min(least, cornerDistance2(a, corner, b));
    least = Math.min(least, cornerDistance2(b, corner, a));
  }
  return least;
}

/** Squared distance from the point at `p[at..at+2]` to triangle `t`. */
function cornerDistance2(p: Float64Array, at: number, t: Float64Array): number {
  return closestPointOnTriangle(
    p[at]!,
    p[at + 1]!,
    p[at + 2]!,
    t[0]!,
    t[1]!,
    t[2]!,
    t[3]!,
    t[4]!,
    t[5]!,
    t[6]!,
    t[7]!,
    t[8]!,
    UNREAD,
  );
}
