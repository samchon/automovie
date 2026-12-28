import type { IAutoMovieHeightRule } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IBedEdge } from "./IBedEdge";
import type { IGroundDivision } from "./IGroundDivision";

/**
 * Divide a convex polygon by a convex area, one half-plane after another.
 *
 * Each edge of the area cuts the part beyond it off what is left, as
 * `CSG.Plane.splitPolygon` of csg.js `a8512afb` (`csg.js`, MIT) divides by a
 * plane: a corner within the clip distance of the edge's line belongs to both
 * parts. A polygon that shares no area with the other one comes back whole.
 *
 * @reference [csg.js](https://github.com/evanw/csg.js): the division of a polygon by a
 * plane
 * @param area Corners, counterclockwise as points of `x` and `z`.
 * @param clip Clip distance in metres, from `groundClipDistance`.
 * @param edges Precomputed outward unit normals for each edge of `area`, when reused across calls.
 */
export function subtractBed(
  polygon: readonly IAutoMovieHeightRule.IBedCorner[],
  area: readonly IAutoMovieHeightRule.IBedCorner[],
  clip: number,
  edges?: readonly Pick<IBedEdge, "from" | "nx" | "nz">[],
): IGroundDivision {
  const whole: IGroundDivision = { inside: null, outside: [polygon] };
  const outside: (readonly IAutoMovieHeightRule.IBedCorner[])[] = [];
  let left: readonly IAutoMovieHeightRule.IBedCorner[] = polygon;
  const edgeCount: number = edges !== undefined ? edges.length : area.length;
  for (let i: number = 0; i < edgeCount; ++i) {
    let from: IAutoMovieHeightRule.IBedCorner;
    let nx: number;
    let nz: number;
    if (edges !== undefined) {
      const edge = edges[i]!;
      from = edge.from;
      nx = edge.nx;
      nz = edge.nz;
    } else {
      from = area[i]!;
      const to: IAutoMovieHeightRule.IBedCorner = area[(i + 1) % area.length]!;
      const length: number = hypotBinary64(to.x - from.x, to.z - from.z);
      nx = (to.z - from.z) / length;
      nz = (from.x - to.x) / length;
    }
    const count: number = left.length;
    const distances: number[] = new Array<number>(count);
    let hasPos: boolean = false;
    let hasNeg: boolean = false;
    for (let k: number = 0; k < count; ++k) {
      const corner: IAutoMovieHeightRule.IBedCorner = left[k]!;
      const raw: number = (corner.x - from.x) * nx + (corner.z - from.z) * nz;
      const distance: number = Math.abs(raw) <= clip ? 0 : raw;
      distances[k] = distance;
      if (distance > 0) hasPos = true;
      else if (distance < 0) hasNeg = true;
    }
    if (!hasPos) continue;
    if (!hasNeg) return whole;
    const kept: IAutoMovieHeightRule.IBedCorner[] = [];
    const cut: IAutoMovieHeightRule.IBedCorner[] = [];
    for (let k: number = 0; k < count; ++k) {
      const corner: IAutoMovieHeightRule.IBedCorner = left[k]!;
      const next: number = (k + 1) % count;
      const here: number = distances[k]!;
      const there: number = distances[next]!;
      if (here <= 0) kept.push(corner);
      if (here >= 0) cut.push(corner);
      if (here * there < 0) {
        const crossing: IAutoMovieHeightRule.IBedCorner = cross(
          corner,
          left[next]!,
          here,
          there,
        );
        kept.push(crossing);
        cut.push(crossing);
      }
    }
    outside.push(cut);
    left = kept;
  }
  return { inside: left, outside };
}

/** The crossing of an edge, equal from both of its ends. */
function cross(
  a: IAutoMovieHeightRule.IBedCorner,
  b: IAutoMovieHeightRule.IBedCorner,
  da: number,
  db: number,
): IAutoMovieHeightRule.IBedCorner {
  if (a.x > b.x || (a.x === b.x && a.z > b.z)) {
    const tmpPoint: IAutoMovieHeightRule.IBedCorner = a;
    a = b;
    b = tmpPoint;
    const tmpDist: number = da;
    da = db;
    db = tmpDist;
  }
  const t: number = da / (da - db);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}
