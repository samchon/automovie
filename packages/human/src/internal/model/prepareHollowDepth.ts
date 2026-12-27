import {
  AutoMovieGeometryConvexHullOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * How far taut cloth stands off a face where it bridges a hollow.
 *
 * Cloth drawn over a body follows the convex hull of the skin it rests on. A
 * face in a hollow lies inside that hull, and its depth is the way along its
 * normal to the hull. A face on a bulge or a flat has none. The rule reads only
 * points, so it holds for any body in any pose and at any size.
 *
 * A narrow peak between sampled directions can change the clearance.
 * Keep every point for the hull. Coplanar support triangles can repeat
 * a plane without changing the minimum distance to it.
 *
 * @param points `XYZ` of the skin on which the cloth rests.
 * @returns Depth of a face of nine coordinates, in the unit of the points.
 */
export function prepareHollowDepth(
  points: ArrayLike<number>,
): (face: readonly number[]) => number {
  const support: IAutoMovieVector3[] = [];
  let reach: number = 0;
  for (let at = 0; at < points.length; at += 3) {
    const point: IAutoMovieVector3 = {
      x: points[at]!,
      y: points[at + 1]!,
      z: points[at + 2]!,
    };
    support.push(point);
    reach = Math.max(
      reach,
      Math.abs(point.x),
      Math.abs(point.y),
      Math.abs(point.z),
    );
  }
  const faces = AutoMovieGeometryConvexHullOperations.buildPhysicalHullPlanes(
    support,
  );
  // Corners of a flat side stand off its plane by the rounding of coordinates.
  const rounding: number = 16 * Number.EPSILON * reach;
  function exit(
    x: number,
    y: number,
    z: number,
    normal: readonly number[],
  ): number {
    let depth: number = Infinity;
    for (const { normal: out, offset } of faces) {
      const margin: number = offset - (out.x * x + out.y * y + out.z * z);
      if (margin <= rounding) return 0;
      const speed: number =
        out.x * normal[0]! + out.y * normal[1]! + out.z * normal[2]!;
      if (speed > 0) depth = Math.min(depth, margin / speed);
    }
    return depth;
  }
  return function hollowDepth(face: readonly number[]): number {
    if (!faces.length) return 0;
    const [a, b, c, d, e, f, g, h, i] = face as Face;
    const x: number = (e - b) * (i - c) - (f - c) * (h - b);
    const y: number = (f - c) * (g - a) - (d - a) * (i - c);
    const z: number = (d - a) * (h - b) - (e - b) * (g - a);
    const length: number = AutoMovieGeometryMath.hypot(x, y, z);
    if (length === 0) return 0;
    const normal: number[] = [x / length, y / length, z / length];
    // A large face on a steep wall is deeper at a corner than in its middle.
    return Math.max(
      exit((a + d + g) / 3, (b + e + h) / 3, (c + f + i) / 3, normal),
      exit(a, b, c, normal),
      exit(d, e, f, normal),
      exit(g, h, i, normal),
    );
  };
}

type Face = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
