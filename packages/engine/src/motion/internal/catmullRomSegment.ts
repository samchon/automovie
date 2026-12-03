import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The centripetal Catmull-Rom segment from `b` to `c`, whose neighbours are `a`
 * and `d`: Barry and Goldman's nonuniform knots at the square root of each
 * chord, which neither loop nor cusp within a segment (Yuksel, Schaefer and
 * Keyser 2011). Ported from three.js `CatmullRomCurve3`'s
 * `initNonuniformCatmullRom` (mrdoob/three.js r160,
 * `src/extras/curves/CatmullRomCurve3.js`, MIT). Its spacing guard is left out,
 * since consecutive points differ.
 */
export function catmullRomSegment(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
): catmullRomSegment.IPathCubic {
  const before: number = knot(a, b);
  const own: number = knot(b, c);
  const after: number = knot(c, d);
  return {
    x: axis(a.x, b.x, c.x, d.x, before, own, after),
    y: axis(a.y, b.y, c.y, d.y, before, own, after),
    z: axis(a.z, b.z, c.z, d.z, before, own, after),
  };
}

export namespace catmullRomSegment {
  /*
   * One cubic of a path in its share `u` from 0 to 1, per axis, ascending powers.
   */
  export interface IPathCubic {
    x: readonly number[];
    y: readonly number[];
    z: readonly number[];
  }

  /*
   * The straight segment from `b` to `c`.
   */
  export function straightSegment(
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
  ): catmullRomSegment.IPathCubic {
    return {
      x: [b.x, c.x - b.x, 0, 0],
      y: [b.y, c.y - b.y, 0, 0],
      z: [b.z, c.z - b.z, 0, 0],
    };
  }
}

/*
 * The centripetal knot width between two points.
 */
function knot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
}

/*
 * One axis' cubic: the nonuniform end tangents scaled to the segment's share.
 */
function axis(
  a: number,
  b: number,
  c: number,
  d: number,
  before: number,
  own: number,
  after: number,
): number[] {
  const start: number =
    ((b - a) / before - (c - a) / (before + own) + (c - b) / own) * own;
  const end: number =
    ((c - b) / own - (d - b) / (own + after) + (d - c) / after) * own;
  return [
    b,
    start,
    -3 * b + 3 * c - 2 * start - end,
    2 * b - 2 * c + start + end,
  ];
}
