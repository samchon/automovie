import {
  type AutoMovieCubicBezierControls3,
  type AutoMovieVector3Tuple,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";

/**
 * Read one span's Bernstein derivative in local t.
 *
 * Its three control differences are each computed once.
 */
export function cubicSpanDerivative64(
  p: AutoMovieCubicBezierControls3,
): (t: number) => Readonly<AutoMovieVector3Tuple> {
  const p0 = p[0];
  const p1 = p[1];
  const p2 = p[2];
  const p3 = p[3];
  const d0x: number = p1[0] - p0[0];
  const d0y: number = p1[1] - p0[1];
  const d0z: number = p1[2] - p0[2];
  const d1x: number = p2[0] - p1[0];
  const d1y: number = p2[1] - p1[1];
  const d1z: number = p2[2] - p1[2];
  const d2x: number = p3[0] - p2[0];
  const d2y: number = p3[1] - p2[1];
  const d2z: number = p3[2] - p2[2];
  // Detects overflow of this code's own control differences, which leaves the
  // speed unreadable.
  if (
    AutoMovieGeometryMath.overflowsBinary64(d0x) ||
    AutoMovieGeometryMath.overflowsBinary64(d0y) ||
    AutoMovieGeometryMath.overflowsBinary64(d0z) ||
    AutoMovieGeometryMath.overflowsBinary64(d1x) ||
    AutoMovieGeometryMath.overflowsBinary64(d1y) ||
    AutoMovieGeometryMath.overflowsBinary64(d1z) ||
    AutoMovieGeometryMath.overflowsBinary64(d2x) ||
    AutoMovieGeometryMath.overflowsBinary64(d2y) ||
    AutoMovieGeometryMath.overflowsBinary64(d2z)
  )
    throw new Error("Cubic speed integration overflow");
  return (t: number): Readonly<AutoMovieVector3Tuple> => {
    const s: number = 1 - t;
    const s2: number = s * s;
    const st2: number = 2 * s * t;
    const t2: number = t * t;
    return [
      3 * (s2 * d0x + st2 * d1x + t2 * d2x),
      3 * (s2 * d0y + st2 * d1y + t2 * d2y),
      3 * (s2 * d0z + st2 * d1z + t2 * d2z),
    ];
  };
}
