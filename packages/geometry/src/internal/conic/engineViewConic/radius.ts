import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import { guide } from "../engineConicArc/guide";
import { half } from "../engineConicArc/half";
import { read } from "./read";
import { unread } from "./unread";
import { cosBinary64, hypotBinary64, sinBinary64 } from "../../binary64/binary64Operations";

/**
 * Read the conic or G2-end source at a periodic angle.
 *
 * Throws for a failed curve or a phase without an admitted ray; `read` is the
 * nullable reading.
 */
export function radius(
  curve: IAutoMovieViewConic.ICurve,
  phi: number,
): IAutoMoviePolarSector.Jet {
  if (curve.failure !== null || !Number.isFinite(phi)) throw new Error(unread(curve, phi));
  const turn: number = 2 * Math.PI;
  const quarter: number = Math.PI / 2;
  const remainder: number = phi % turn;
  const index: number = Math.min(3, Math.floor(Math.abs(remainder) / quarter));
  const distance: number = Math.abs(remainder) - index * quarter;
  const reflected: boolean = remainder < 0 && distance !== 0;
  const q: number = reflected
    ? 3 - index
    : remainder < 0
      ? (4 - index) % 4
      : index;
  const local: number = reflected ? quarter - distance : distance;
  const toEnd: number = reflected ? distance : quarter - local;
  const arc: IAutoMovieViewConic.IQuarter = curve.quarters[q]!;
  if (local === 0) return [arc.extents[0], 0, arc.guides[0]];
  if (
    (arc.start !== null && local < arc.start.angle) ||
    (arc.end !== null && toEnd < arc.end.angle)
  ) {
    const ray: IAutoMovieViewConic.IRay | null = read(curve, phi);
    if (ray === null) throw new Error(unread(curve, phi));
    return ray.radial;
  }
  if (local < 0 || local > quarter) throw new Error(unread(curve, phi));

  const a: number = arc.extents[0];
  const b: number = arc.extents[1];
  const r: number = arc.shoulder;
  const A: number = a * sinBinary64(local);
  const B: number = b * cosBinary64(local);
  const w: number = r / (1 - r);
  const reverse: boolean = local === quarter || A > B;
  const t: number = local === quarter ? 0 : half(reverse ? B / A : A / B, w);
  const first: number = reverse ? b : a;
  const second: number = reverse ? a : b;
  if (t === 0) {
    const g: IAutoMoviePolarSector.IGuide = guide(first, second, r, 0);
    return [g.value, reverse ? -g.slope : g.slope, g.curvature];
  }
  const scale: number = first > second ? first : second;
  const x: number = first / scale;
  const y: number = second / scale;
  const s: number = 1 - t;
  const twoW: number = 2 * w;
  const middle: number = twoW * t * s;
  const left: number = s * s + middle;
  const right: number = middle + t * t;
  const D: number = left + t * t;
  const c0: number = (x * left) / D;
  const c1: number = (y * right) / D;
  const oneMinus2t: number = 1 - 2 * t;
  const D1: number = -2 * s + twoW * oneMinus2t + 2 * t;
  const D2: number = 4 - 4 * w;
  const n1x: number = -2 * s * x + twoW * oneMinus2t * x;
  const n1y: number = twoW * oneMinus2t * y + 2 * t * y;
  const n2x: number = 2 * x - 4 * w * x;
  const n2y: number = 2 * y - 4 * w * y;
  const c1x: number = (n1x - c0 * D1) / D;
  const c1y: number = (n1y - c1 * D1) / D;
  const c2x: number = (n2x - 2 * c1x * D1 - c0 * D2) / D;
  const c2y: number = (n2y - 2 * c1y * D1 - c1 * D2) / D;
  const absC0: number = c0 < 0 ? -c0 : c0;
  const absC1: number = c1 < 0 ? -c1 : c1;
  const maxC: number = absC0 > absC1 ? absC0 : absC1;
  const rho: number =
    maxC > 1e-150 && maxC < 1e150
      ? Math.sqrt(c0 * c0 + c1 * c1)
      : hypotBinary64(c0, c1);
  const rho2: number = rho * rho;
  const rt: number = (c0 * c1x + c1 * c1y) / rho;
  const pt: number = (c0 * c1y - c1 * c1x) / rho2;
  const rtt: number =
    (c1x * c1x + c1y * c1y + c0 * c2x + c1 * c2y - rt * rt) / rho;
  const ptt: number = (c0 * c2y - c1 * c2x) / rho2 - (2 * pt * rt) / rho;
  const slope: number = (rt / pt) * scale;
  return [
    rho * scale,
    reverse ? -slope : slope,
    ((rtt * pt - rt * ptt) / (pt * pt * pt)) * scale,
  ];
}
