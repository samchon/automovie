import type { IAutoMovieConicArc } from "../../../geometry/curve/IAutoMovieConicArc";
import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";
import { guide } from "./guide";
import { half } from "./half";
import { cosBinary64, hypotBinary64, logBinary64, sinBinary64 } from "../../binary64/binary64Operations";

/** Locate the ray of a phase once, for both numeric and source readers. */
export function locate(
  a: number,
  b: number,
  r: number,
  phi: number,
): IAutoMovieConicArc.IRay | null {
  if (!(phi >= 0 && phi <= Math.PI / 2)) return null;

  const A: number = a * sinBinary64(phi);
  const B: number = b * cosBinary64(phi);
  const w: number = r / (1 - r);
  const reverse: boolean = phi === Math.PI / 2 || A > B;
  const t: number =
    phi === Math.PI / 2 ? 0 : half(reverse ? B / A : A / B, w);
  const first: number = reverse ? b : a;
  const second: number = reverse ? a : b;
  const scale: number = Math.max(first, second);
  const x: number = first / scale;
  const y: number = second / scale;

  // Scalar binary64 evaluation matching pointBasis/velocity/norm/restorePoint/orient bit for bit.
  const pGauge: number = Math.max(Math.abs(x), Math.abs(y));
  const bx: number = x / pGauge;
  const by: number = y / pGauge;
  const s: number = 1 - t;
  const middle: number = 2 * w * t * s;
  const left: number = s * s + middle;
  const right: number = middle + t * t;
  const denominator: number = left + t * t;
  const normPx: number = ((bx * left) / denominator) * pGauge;
  const normPy: number = ((by * right) / denominator) * pGauge;
  const spx: number = ((2 * bx * t * (s + w * t)) / denominator) / denominator;
  const spy: number = ((2 * by * s * (t + w * s)) / denominator) / denominator;
  const vGauge: number = Math.max(Math.abs(spx), Math.abs(spy));
  const vxNorm: number = spx / vGauge;
  const vyNorm: number = spy / vGauge;
  const vLen: number = vGauge * Math.sqrt(vxNorm * vxNorm + vyNorm * vyNorm);
  const tanX: number = (0 - spx) / vLen;
  const tanY: number = spy / vLen;

  let val: number;
  let slp: number;
  let curv: number;
  if (t === 0) {
    const g: IAutoMoviePolarSector.IGuide = guide(first, second, r, t);
    val = g.value;
    slp = g.slope;
    curv = g.curvature;
  } else {
    const oneMinus2t: number = 1 - 2 * t;
    const twoW: number = 2 * w;
    const D1: number = -2 * s + twoW * oneMinus2t + 2 * t;
    const D2: number = 4 - 4 * w;
    const n1x: number = -2 * s * x + twoW * oneMinus2t * x;
    const n1y: number = twoW * oneMinus2t * y + 2 * t * y;
    const n2x: number = 2 * x - 4 * w * x;
    const n2y: number = 2 * y - 4 * w * y;
    const c1x: number = (n1x - normPx * D1) / denominator;
    const c1y: number = (n1y - normPy * D1) / denominator;
    const c2x: number = (n2x - 2 * c1x * D1 - normPx * D2) / denominator;
    const c2y: number = (n2y - 2 * c1y * D1 - normPy * D2) / denominator;
    const rho: number = hypotBinary64(normPx, normPy);
    const rho2: number = rho * rho;
    const rt: number = (normPx * c1x + normPy * c1y) / rho;
    const pt: number = (normPx * c1y - normPy * c1x) / rho2;
    const rtt: number =
      (c1x * c1x + c1y * c1y + normPx * c2x + normPy * c2y - rt * rt) / rho;
    const ptt: number =
      (normPx * c2y - normPy * c2x) / rho2 - (2 * pt * rt) / rho;
    val = rho * scale;
    slp = (rt / pt) * scale;
    curv = ((rtt * pt - rt * ptt) / (pt * pt * pt)) * scale;
  }

  const spxScaled: number = normPx * scale;
  const spyScaled: number = normPy * scale;
  const point: readonly [number, number] = reverse
    ? [spyScaled, spxScaled]
    : [spxScaled, spyScaled];
  const tangent: readonly [number, number] = reverse
    ? [0 - tanY, 0 - tanX]
    : [tanX, tanY];

  const v: number = hypotBinary64(x * t * (s + w * t), y * s * (t + w * s));
  const logCurvature: number =
    logBinary64(x) +
    logBinary64(y) +
    logBinary64(w) +
    3 * logBinary64(denominator) -
    logBinary64(2) -
    3 * logBinary64(v) -
    logBinary64(scale);

  return {
    point,
    tangent,
    radial: [val, reverse ? -slp : slp, curv],
    logCurvature,
    native: t,
    clock: null,
    position: t === 0 ? "first" : "interior",
    reverse,
  };
}
