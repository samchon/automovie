import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { ISweepDomainPoint } from "../mesh-sweep/ISweepDomainPoint";
import type { IFacePoint } from "./IFacePoint";
import { LOCATE_SURFACE_COORDINATE_NEWTON } from "./LOCATE_SURFACE_COORDINATE_NEWTON";
import { sampleBilinearFace } from "./sampleBilinearFace";
import { SURFACE_FACE_SLACK } from "./SURFACE_FACE_SLACK";
import { withinFaceSlack } from "./withinFaceSlack";

/**
 * Invert one face's bilinear chart at a point.
 *
 * The Jacobian determinant of a bilinear chart is affine on the square.
 */
export function invertBilinearFace(
  c: readonly IFacePoint[],
  s: number,
  t: number,
  width: number,
  height: number,
): ISweepDomainPoint | null {
  const bottomS: number = c[1]!.s - c[0]!.s,
    bottomT: number = c[1]!.t - c[0]!.t,
    topS: number = c[2]!.s - c[3]!.s,
    topT: number = c[2]!.t - c[3]!.t,
    leftS: number = c[3]!.s - c[0]!.s,
    leftT: number = c[3]!.t - c[0]!.t,
    rightS: number = c[2]!.s - c[1]!.s,
    rightT: number = c[2]!.t - c[1]!.t;
  const determinants: number[] = [
    bottomS * leftT - leftS * bottomT,
    bottomS * rightT - rightS * bottomT,
    topS * rightT - rightS * topT,
    topS * leftT - leftS * topT,
  ];
  const lo: number = Math.min(...determinants),
    hi: number = Math.max(...determinants);
  if ((lo === 0 && hi === 0) || (lo < 0 && hi > 0)) return null;

  let a: number = 0.5,
    b: number = 0.5;
  for (let k: number = 0; k < LOCATE_SURFACE_COORDINATE_NEWTON; ++k) {
    const fs: number = sampleBilinearFace(c, "s", a, b) - s,
      ft: number = sampleBilinearFace(c, "t", a, b) - t;
    const sa: number = (1 - b) * bottomS + b * topS,
      ta: number = (1 - b) * bottomT + b * topT,
      sb: number = (1 - a) * leftS + a * rightS,
      tb: number = (1 - a) * leftT + a * rightT;
    const det: number = sa * tb - sb * ta;
    // Chart coordinates lie in the unit square, so only the division by a
    // tiny determinant can overflow this code's own Newton step.
    if (det === 0) return null;
    const nextA: number = a - (fs * tb - sb * ft) / det,
      nextB: number = b - (sa * ft - fs * ta) / det;
    if (overflowsBinary64(nextA) || overflowsBinary64(nextB)) return null;
    if (nextA === a && nextB === b) break;
    a = nextA;
    b = nextB;
  }
  if (!withinFaceSlack(a) || !withinFaceSlack(b)) return null;
  const u: number = Math.min(1, Math.max(0, a)),
    v: number = Math.min(1, Math.max(0, b));
  const finalDet: number =
    ((1 - v) * bottomS + v * topS) * ((1 - u) * leftT + u * rightT) -
    ((1 - u) * leftS + u * rightS) * ((1 - v) * bottomT + v * topT);
  if (
    finalDet === 0 ||
    Math.abs(sampleBilinearFace(c, "s", u, v) - s) / width >
      SURFACE_FACE_SLACK ||
    Math.abs(sampleBilinearFace(c, "t", u, v) - t) / height >
      SURFACE_FACE_SLACK
  )
    return null;
  return { u, v };
}
