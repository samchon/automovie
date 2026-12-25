import type { IAutoMovieConicArc } from "../../../geometry/curve/IAutoMovieConicArc";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import { half } from "../engineConicArc/half";
import { locate as hermiteLocate } from "../engineConicHermite/locate";
import { cosBinary64, hypotBinary64, sinBinary64 } from "../../binary64/binary64Operations";

const TURN: number = 2 * Math.PI;
const QUARTER: number = Math.PI / 2;

/**
 * Read only the primal radius `r` at a periodic angle, matching
 * `read(curve, phi)?.radial[0] ?? null` bitwise (`Object.is`) without
 * computing polar derivatives, `logCurvature`, `tangent`, or `orient`.
 */
export function radiusValue(
  curve: IAutoMovieViewConic.ICurve,
  phi: number,
): number | null {
  if (curve.failure !== null) return null;
  const remainder: number = phi % TURN;
  const index: number = Math.min(3, Math.floor(Math.abs(remainder) / QUARTER));
  const distance: number = Math.abs(remainder) - index * QUARTER;
  const reflected: boolean = remainder < 0 && distance !== 0;
  const q: number = reflected
    ? 3 - index
    : remainder < 0
      ? (4 - index) % 4
      : index;
  const local: number = reflected ? QUARTER - distance : distance;
  const toEnd: number = reflected ? distance : QUARTER - local;
  const arc: IAutoMovieViewConic.IQuarter = curve.quarters[q]!;
  if (local === 0) {
    // Match `read.ts`: verify arc exists (local=0 is in [0, pi/2]) then return exact guide extent.
    return arc.extents[0];
  }
  if (arc.start !== null && local < arc.start.angle) {
    const ray: IAutoMovieConicArc.IRay | null = hermiteLocate(arc.start, local);
    return ray === null ? null : ray.radial[0];
  }
  if (arc.end !== null && toEnd < arc.end.angle) {
    const ray: IAutoMovieConicArc.IRay | null = hermiteLocate(arc.end, toEnd);
    return ray === null ? null : ray.radial[0];
  }
  if (local < 0 || local > QUARTER) return null;
  const a: number = arc.extents[0];
  const b: number = arc.extents[1];
  const r: number = arc.shoulder;
  const A: number = a * sinBinary64(local);
  const B: number = b * cosBinary64(local);
  const w: number = r / (1 - r);
  const reverse: boolean = local === QUARTER || A > B;
  const t: number = local === QUARTER ? 0 : half(reverse ? B / A : A / B, w);
  const first: number = reverse ? b : a;
  const second: number = reverse ? a : b;
  if (t === 0) return first;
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
  return hypotBinary64(c0, c1) * scale;
}
