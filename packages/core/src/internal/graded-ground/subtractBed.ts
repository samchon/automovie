import type { IAutoMovieHeightRule } from "@automovie/interface";

import { CLIP_EPSILON } from "../primitive-meshing/CLIP_EPSILON";

/** A convex polygon divided by another one. */
export interface IGroundDivision {
  /** What lies in the other one; `null` when they share no area. */
  readonly inside: readonly IAutoMovieHeightRule.IBedCorner[] | null;

  /** Convex polygons that make up the rest. */
  readonly outside: readonly (readonly IAutoMovieHeightRule.IBedCorner[])[];
}

/**
 * Divide a convex polygon by a convex area, one half-plane after another.
 *
 * Each edge of the area cuts the part beyond it off what is left, as
 * `CSG.Plane.splitPolygon` of csg.js `a8512afb` (`csg.js`, MIT) divides by a
 * plane: a corner within the clip distance of the edge's line belongs to both
 * parts. A polygon that shares no area with the other one comes back whole.
 *
 * @param area Corners, counterclockwise as points of `x` and `z`.
 */
export function subtractBed(
  polygon: readonly IAutoMovieHeightRule.IBedCorner[],
  area: readonly IAutoMovieHeightRule.IBedCorner[],
): IGroundDivision {
  const whole: IGroundDivision = { inside: null, outside: [polygon] };
  const outside: (readonly IAutoMovieHeightRule.IBedCorner[])[] = [];
  let left: readonly IAutoMovieHeightRule.IBedCorner[] = polygon;
  for (let i: number = 0; i < area.length; ++i) {
    const from: IAutoMovieHeightRule.IBedCorner = area[i]!;
    const to: IAutoMovieHeightRule.IBedCorner = area[(i + 1) % area.length]!;
    const length: number = Math.hypot(to.x - from.x, to.z - from.z);
    const nx: number = (to.z - from.z) / length;
    const nz: number = (from.x - to.x) / length;
    const distances: readonly number[] = left.map(
      ({ x, z }: IAutoMovieHeightRule.IBedCorner): number => {
        const distance: number = (x - from.x) * nx + (z - from.z) * nz;
        return Math.abs(distance) <= CLIP_EPSILON ? 0 : distance;
      },
    );
    if (!distances.some((distance: number): boolean => distance > 0)) continue;
    if (!distances.some((distance: number): boolean => distance < 0))
      return whole;
    const kept: IAutoMovieHeightRule.IBedCorner[] = [];
    const cut: IAutoMovieHeightRule.IBedCorner[] = [];
    left.forEach((corner: IAutoMovieHeightRule.IBedCorner, k: number): void => {
      const next: number = (k + 1) % left.length;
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
    });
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
  if (a.x > b.x || (a.x === b.x && a.z > b.z)) return cross(b, a, db, da);
  const t: number = da / (da - db);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}
