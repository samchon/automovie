import { AutoMovieGeometryMath as Geometry } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBodyDemand } from "./IBodyDemand";

const hull = Geometry.prepareConvexHull2D();

/**
 * The edges of the level area that points span, their normals outward.
 *
 * A point is bounded on four sides and a line on its two sides and its two ends,
 * so every set of bearings has edges, however thin.
 */
export function supportEdges(points: readonly Vector[]): IBodyDemand.IEdge[] {
  const loop: readonly Vector[] = hull(points);
  const normals: Vector[] = [];
  if (loop.length > 2) {
    // The loop runs counter-clockwise in x and z.
    for (const [i, a] of loop.entries()) {
      const b: Vector = loop[(i + 1) % loop.length]!;
      const length: number = Math.hypot(b.x - a.x, b.z - a.z);
      normals.push({ x: (b.z - a.z) / length, y: 0, z: (a.x - b.x) / length });
    }
  } else {
    const [a, b] = loop;
    const length: number = b ? Math.hypot(b.x - a!.x, b.z - a!.z) : 0;
    const x: number = length === 0 ? 1 : (b!.x - a!.x) / length;
    const z: number = length === 0 ? 0 : (b!.z - a!.z) / length;
    normals.push({ x, y: 0, z }, { x: -x, y: 0, z: -z }, { x: -z, y: 0, z: x }, { x: z, y: 0, z: -x });
  }
  return normals.map((normal) => ({
    normal, offset: loop.reduce((most, p) => Math.max(most, normal.x * p.x + normal.z * p.z), -Infinity),
  }));
}
