import { type AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieMeasureContourFace64 } from "../../../geometry/curve/IAutoMovieMeasureContourFace64";
import { hypotBinary64 } from "../../binary64/binary64Operations";

/** Measure a contour face's area by the millimetre and metre predicates. */
export function measureContourFace64(
  p: AutoMovieVector3Tuple,
  q: AutoMovieVector3Tuple,
  r: AutoMovieVector3Tuple,
): IAutoMovieMeasureContourFace64.IResult {
  function area(
    x: number, y: number, z: number,
    u: number, v: number, w: number,
    a: number, b: number, c: number,
  ): number {
    const ax: number = u - x;
    const ay: number = v - y;
    const az: number = w - z;
    const bx: number = a - x;
    const by: number = b - y;
    const bz: number = c - z;
    return hypotBinary64(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
  }
  const [px, py, pz] = p;
  const [qx, qy, qz] = q;
  const [rx, ry, rz] = r;
  return {
    millimetresSquared: area(px, py, pz, qx, qy, qz, rx, ry, rz),
    // Conversion can collapse distinct source points in the published mesh.
    metresSquared: area(
      px * 0.001, py * 0.001, pz * 0.001,
      qx * 0.001, qy * 0.001, qz * 0.001,
      rx * 0.001, ry * 0.001, rz * 0.001,
    ),
  };
}
