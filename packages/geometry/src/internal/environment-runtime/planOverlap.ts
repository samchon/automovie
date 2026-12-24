import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

// Box2D 8c661469 src/manifold.c:680-716,771-775. Both rings are convex.
// Positive depth denotes intersecting interiors. Touching has zero depth.
export function planOverlap(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
): number {
  let depth: number = Infinity;
  for (const ring of [a, b]) for (const [i, p] of ring.entries()) {
    const q = ring[(i + 1) % ring.length]!;
    const x: number = q.z - p.z;
    const z: number = p.x - q.x;
    const norm: number = hypotBinary64(x, z);
    if (norm <= 0) throw new RangeError("Collapsed plan edge");
    const project = (v: IAutoMovieVector3): number => ((v.x -
      p.x) * x +
      (v.z -
      p.z) * z) /
      norm;
    const first = a.map(project);
    const second = b.map(project);
    depth =
      Math.min(depth, Math.max(...first) - Math.min(...second), Math.max(...second) - Math.min(...first));
    if (depth <= 0) break;
  }
  return depth;
}
