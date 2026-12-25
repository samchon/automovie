import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";
import { atan2Binary64, hypotBinary64 } from "../../binary64/binary64Operations";

/** Read the polar guide of an evaluated normalized interior point. */
export function interiorGuide(
  A: number,
  B: number,
  w: number,
  t: number,
  start: number,
  scale: number,
  C: readonly [number, number],
): IAutoMoviePolarSector.IGuide {
  const c0: number = C[0];
  const c1: number = C[1];
  const s: number = 1 - t;
  const oneMinus2t: number = 1 - 2 * t;
  const twoW: number = 2 * w;
  const D: number = s * s + twoW * t * s + t * t;
  const D1: number = -2 * s + twoW * oneMinus2t + 2 * t;
  const D2: number = 4 - 4 * w;
  const n1x: number = -2 * s * A + twoW * oneMinus2t * A;
  const n1y: number = twoW * oneMinus2t * B + 2 * t * B;
  const n2x: number = 2 * A - 4 * w * A;
  const n2y: number = 2 * B - 4 * w * B;
  const c1x: number = (n1x - c0 * D1) / D;
  const c1y: number = (n1y - c1 * D1) / D;
  const c2x: number = (n2x - 2 * c1x * D1 - c0 * D2) / D;
  const c2y: number = (n2y - 2 * c1y * D1 - c1 * D2) / D;
  const rho: number = hypotBinary64(c0, c1);
  const rho2: number = rho * rho;
  const rt: number = (c0 * c1x + c1 * c1y) / rho;
  const pt: number = (c0 * c1y - c1 * c1x) / rho2;
  const rtt: number =
    (c1x * c1x + c1y * c1y + c0 * c2x + c1 * c2y - rt * rt) / rho;
  const ptt: number = (c0 * c2y - c1 * c2x) / rho2 - (2 * pt * rt) / rho;
  return {
    angle: start + atan2Binary64(c1, c0),
    value: rho * scale,
    slope: (rt / pt) * scale,
    curvature: ((rtt * pt - rt * ptt) / (pt * pt * pt)) * scale,
  };
}
