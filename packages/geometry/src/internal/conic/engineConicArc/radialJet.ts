import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";
import { guide } from "./guide";
import { half } from "./half";
import { cosBinary64, hypotBinary64, sinBinary64 } from "../../binary64/binary64Operations";

/**
 * Read only the polar radial jet `[r, dr/dphi, d2r/dphi2]` of a rational
 * quadratic quarter arc, matching `locate(a, b, r, phi).radial` bitwise
 * without computing `logCurvature`, `tangent`, `orient`, or `Math.atan2`.
 */
export function radialJet(
  a: number,
  b: number,
  r: number,
  phi: number,
): IAutoMoviePolarSector.Jet | null {
  if (!(phi >= 0 && phi <= Math.PI / 2)) return null;
  const A: number = a * sinBinary64(phi);
  const B: number = b * cosBinary64(phi);
  const w: number = r / (1 - r);
  const reverse: boolean = phi === Math.PI / 2 || A > B;
  const t: number =
    phi === Math.PI / 2 ? 0 : half(reverse ? B / A : A / B, w);
  const first: number = reverse ? b : a;
  const second: number = reverse ? a : b;
  if (t === 0) {
    const g: IAutoMoviePolarSector.IGuide = guide(first, second, r, 0);
    return [g.value, reverse ? -g.slope : g.slope, g.curvature];
  }
  const scale: number = Math.max(first, second);
  const x: number = first / scale;
  const y: number = second / scale;
  const gauge: number = Math.max(Math.abs(x), Math.abs(y));
  const gx: number = x / gauge;
  const gy: number = y / gauge;
  const s: number = 1 - t;
  const middle: number = 2 * w * t * s;
  const left: number = s * s + middle;
  const right: number = middle + t * t;
  const D: number = left + t * t;
  const c0: number = ((gx * left) / D) * gauge;
  const c1: number = ((gy * right) / D) * gauge;

  const D1: number = -2 * s + 2 * w * (1 - 2 * t) + 2 * t;
  const D2: number = 4 - 4 * w;
  const n10: number = -2 * s * x + 2 * w * (1 - 2 * t) * x;
  const n11: number = 2 * w * (1 - 2 * t) * y + 2 * t * y;
  const n20: number = 2 * x - 4 * w * x;
  const n21: number = 2 * y - 4 * w * y;
  const c10: number = (n10 - c0 * D1) / D;
  const c11: number = (n11 - c1 * D1) / D;
  const c20: number = (n20 - 2 * c10 * D1 - c0 * D2) / D;
  const c21: number = (n21 - 2 * c11 * D1 - c1 * D2) / D;
  const rho: number = hypotBinary64(c0, c1);
  const rt: number = (c0 * c10 + c1 * c11) / rho;
  const pt: number = (c0 * c11 - c1 * c10) / (rho * rho);
  const rtt: number =
    (c10 * c10 + c11 * c11 + c0 * c20 + c1 * c21 - rt * rt) / rho;
  const ptt: number =
    (c0 * c21 - c1 * c20) / (rho * rho) - (2 * pt * rt) / rho;
  const slope: number = (rt / pt) * scale;
  return [
    rho * scale,
    reverse ? -slope : slope,
    ((rtt * pt - rt * ptt) / (pt * pt * pt)) * scale,
  ];
}
