import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";

/**
 * Certify a grazing contact when an axis-aligned support plane touches both
 * rounded cores. The mean of one exposed set lies in its convex hull. If that
 * mean projects inside a triangle of the other set, both shapes contain it
 * after advancing their radii towards one another. A miss proves nothing.
 */
export function hasFaceContact(
  a: AutoMovieGeometryPhysicsGjkTypes.ISolid,
  b: AutoMovieGeometryPhysicsGjkTypes.ISolid,
): boolean {
  type Axis = "x" | "y" | "z";
  const radius: bigint = grid(a.radius) + grid(b.radius);
  for (const [normal, u, v] of [["x", "y", "z"], ["y", "z", "x"], ["z", "x", "y"]] as const) {
    if (touches(a.points, b.points, normal, u, v) || touches(b.points, a.points, normal, u, v))
      return true;
  }
  return false;

  // Every admitted coordinate is an integer multiple of 2^-1074 metres.
  function grid(value: number): bigint {
    const { significand, exponent } = decomposeFiniteBinary64(value);
    return significand << BigInt(exponent + 1074);
  }

  function touches(
    first: readonly IAutoMovieVector3[], second: readonly IAutoMovieVector3[],
    normal: Axis, u: Axis, v: Axis,
  ): boolean {
    const high: number = first.reduce((h, p) => Math.max(h, p[normal]), -Infinity);
    const low: number = second.reduce((l, p) => Math.min(l, p[normal]), Infinity);
    if (grid(low) - grid(high) !== radius) return false;
    const left = first.filter((p) => p[normal] === high);
    const right = second.filter((p) => p[normal] === low);
    const [points, face] = left.length <= right.length ? [left, right] : [right, left];
    if (face.length < 3) return false;
    // The planar walk only proposes triangles. Exact edge signs certify
    // inclusion even if rounding changes which vertices the walk returns.
    const hull = prepareVertices(u, v)(face);
    const count: bigint = BigInt(points.length);
    const x: bigint = points.reduce((sum, p) => sum + grid(p[u]), 0n);
    const y: bigint = points.reduce((sum, p) => sum + grid(p[v]), 0n);
    const rays = hull.map((p) => ({ x: grid(p[u]) * count - x, y: grid(p[v]) * count - y }));
    for (let i = 2; i < rays.length; ++i) {
      const p = rays[0]!, q = rays[i - 1]!, r = rays[i]!;
      const pq: bigint = p.x * q.y - p.y * q.x;
      const qr: bigint = q.x * r.y - q.y * r.x;
      const rp: bigint = r.x * p.y - r.y * p.x;
      if (pq >= 0n && qr >= 0n && rp >= 0n && pq + qr + rp > 0n) return true;
    }
    return false;
  }
}
