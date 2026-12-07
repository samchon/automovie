import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPathCubic as ICatmullRomSegmentPathCubic } from "./catmull-rom-segment/IPathCubic";
import { catmullRomAxis } from "./catmull-rom-segment/catmullRomAxis";
import { centripetalKnot } from "./catmull-rom-segment/centripetalKnot";

/**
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
): ICatmullRomSegmentPathCubic {
  const before: number = centripetalKnot(a, b);
  const own: number = centripetalKnot(b, c);
  const after: number = centripetalKnot(c, d);
  return {
    x: catmullRomAxis(a.x, b.x, c.x, d.x, before, own, after),
    y: catmullRomAxis(a.y, b.y, c.y, d.y, before, own, after),
    z: catmullRomAxis(a.z, b.z, c.z, d.z, before, own, after),
  };
}
