import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
import { AutoMovieGeometryPlanarGeometry } from "../../architecture/AutoMovieGeometryPlanarGeometry";
import type { IAutoMovieVector2 } from "@automovie/interface";

/**
 * Check crossings on the outline of the faces, keeping the full cut for measurement.
 *
 * At a ring a diagonal can meet the cut at the same place as a panel edge
 * within planar rounding. Its two neighbours then count as nonadjacent.
 * A plane cuts two coplanar triangles in one straight run only when their
 * opposite vertices lie on opposite sides of the shared edge. Certify that
 * on the source triangles, before interpolation can round their hits together.
 *
 * @reference [Shewchuk](https://www.cs.cmu.edu/~quake/robust.html) for exact
 *   orientation in space and on a nondegenerate coordinate projection.
 */
export function sectionCorners(
  positions: Float64Array,
  points: readonly IAutoMovieVector2[],
  edges: readonly [number, number][],
  rounding: number,
): readonly IAutoMovieVector2[] {
  const n: number = points.length;
  let corners: IAutoMovieVector2[] | undefined;
  for (let i = 0; i < n; ++i) {
    const p: IAutoMovieVector2 = points[i]!;
    const previous: number = (i + n - 1) % n;
    const next: number = (i + 1) % n;
    const [a, b] = edges[i]!;
    if (a !== b && (
      AutoMovieGeometryPlanarGeometry.pointOnSegment(points[previous]!, p, p, rounding) ||
      AutoMovieGeometryPlanarGeometry.pointOnSegment(points[next]!, p, p, rounding)
    ) && dividesFace(a, b, edges[previous]!, edges[next]!))
      corners ??= points.slice(0, i);
    else corners?.push(p);
  }
  return corners ?? points;

  function dividesFace(
    a: number,
    b: number,
    before: readonly [number, number],
    after: readonly [number, number],
  ): boolean {
    // Each neighbouring edge shares one endpoint with the diagonal.
    const c: number = before[0] === a ? before[1] : before[0];
    const d: number = after[0] === a ? after[1] : after[0];
    if (AutoMovieGeometryBinary64Operations.orient3d(
      positions[3 * a]!, positions[3 * a + 1]!, positions[3 * a + 2]!,
      positions[3 * b]!, positions[3 * b + 1]!, positions[3 * b + 2]!,
      positions[3 * c]!, positions[3 * c + 1]!, positions[3 * c + 2]!,
      positions[3 * d]!, positions[3 * d + 1]!, positions[3 * d + 2]!,
    ) !== 0) return false;
    for (let x = 0; x < 3; ++x) {
      const y: number = (x + 1) % 3;
      const side = (v: number): number => Math.sign(
        AutoMovieGeometryBinary64Operations.orient2d(
          positions[3 * a + x]!,
          positions[3 * a + y]!,
          positions[3 * b + x]!,
          positions[3 * b + y]!,
          positions[3 * v + x]!,
          positions[3 * v + y]!,
        ),
      );
      const first: number = side(c);
      if (first !== 0) return first === -side(d);
    }
    return false;
  }
}
