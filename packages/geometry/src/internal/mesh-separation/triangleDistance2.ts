import { closestPackedSegments } from "../segment-geometry/closestPackedSegments";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";

/**
 * Squared distance between two triangles that do not cross: the least over
 * their nine edge pairs and each corner against the other triangle.
 */
export function triangleDistance2(
  a: Float64Array,
  b: Float64Array,
  scratch?: Float64Array,
): number {
  const unread: Float64Array = scratch ?? new Float64Array(3);
  let least: number = Infinity;
  for (let i: number = 0; i < 3; ++i) {
    const ai: number = i * 3;
    const aj: number = i === 2 ? 0 : (i + 1) * 3;
    for (let j: number = 0; j < 3; ++j) {
      const bj: number = j * 3;
      const bk: number = j === 2 ? 0 : (j + 1) * 3;
      const d2: number = closestPackedSegments(a, ai, aj, b, bj, bk, unread);
      if (d2 < least) {
        least = d2;
        if (least === 0) return 0;
      }
    }
  }
  for (let corner: number = 0; corner < 9; corner += 3) {
    const da: number = cornerDistance2(a, corner, b, unread);
    if (da < least) {
      least = da;
      if (least === 0) return 0;
    }
    const db: number = cornerDistance2(b, corner, a, unread);
    if (db < least) {
      least = db;
      if (least === 0) return 0;
    }
  }
  return least;
}

/** Squared distance from the point at `p[at..at+2]` to triangle `t`. */
function cornerDistance2(
  p: Float64Array,
  at: number,
  t: Float64Array,
  unread: Float64Array,
): number {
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
    unread,
  );
}
