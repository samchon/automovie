import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import * as AutoMovieGeometryConicOperations from "../../../operations/AutoMovieGeometryConicOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import { hypotBinary64 } from "../../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const evaluate = AutoMovieGeometryConicOperations.evaluate;

/**
 * Evaluate the first-order radial jet `[r, r_s, r_phi]` for one conic ray
 * without heap-allocating 6-element AD jets or computing unused second-order
 * partials and tangent derivatives.
 *
 * Matches `evaluate(prepared, ray)` bitwise (`Object.is`) on `[r, r_s, r_phi]`
 * and falls back to `evaluate` on non-conic G2 Hermite patches or invalid
 * inputs.
 */
export function evaluate1(
  prepared: IAutoMovieViewSectionField.IPrepared,
  ray: IAutoMovieViewConic.IRay,
): IAutoMovieResult<
  readonly [number, number, number],
  IAutoMovieGeometryError,
  null
> {
  if (
    ray.quarter < 0 ||
    ray.quarter >= 4 ||
    (ray.kind === "conic" && ray.native === null) ||
    (ray.kind !== "conic" &&
      ray.position === "interior" &&
      ray.clock === null)
  )
    return refuseGeometry(
      "measurement",
      "The section field has no supported same-geometry numeric ray descriptor.",
      { path: "$input.ray", value: ray },
    );
  if (ray.kind !== "conic") {
    const full: IAutoMovieViewSectionField.IRead = evaluate(prepared, ray);
    return full.success
      ? {
          ...full,
          value: [full.value[0], full.value[1], full.value[2]],
        }
      : full;
  }
  const quarter: IAutoMovieViewConic.IQuarter<IAutoMovieConicFieldJet.IJet> =
    prepared.source.quarters[ray.quarter]!;
  const extents: readonly [
    IAutoMovieConicFieldJet.IJet,
    IAutoMovieConicFieldJet.IJet,
  ] = quarter.extents;
  const shoulder: IAutoMovieConicFieldJet.IJet = quarter.shoulder;
  const native: number = ray.native!;
  if (
    extents[0][0] <= 0 ||
    extents[1][0] <= 0 ||
    shoulder[0] <= 0 ||
    shoulder[0] >= 1
  ) {
    const full: IAutoMovieViewSectionField.IRead = evaluate(prepared, ray);
    return full.success
      ? {
          ...full,
          value: [full.value[0], full.value[1], full.value[2]],
        }
      : full;
  }

  const aJet: IAutoMovieConicFieldJet.IJet = extents[ray.reverse ? 1 : 0];
  const bJet: IAutoMovieConicFieldJet.IJet = extents[ray.reverse ? 0 : 1];
  const a0: number = aJet[0];
  const a1: number = aJet[1];
  const b0: number = bJet[0];
  const b1: number = bJet[1];
  const r0: number = shoulder[0];
  const r1: number = shoulder[1];

  // weight(AD, shoulder) = divide(r, subtract(1, r))
  const oneMinusR: number = 1 - r0;
  const w0: number = r0 / oneMinusR;
  const w1: number = (r1 - w0 * (0 - r1)) / oneMinusR;

  // pointBasis(AD, a, b, w, native)
  const scale: number = Math.max(Math.abs(a0), Math.abs(b0));
  const A0: number = a0 / scale;
  const A1: number = (a1 - A0 * 0) / scale;
  const B0: number = b0 / scale;
  const B1: number = (b1 - B0 * 0) / scale;
  const s: number = 1 - native;
  const twoW0: number = 2 * w0;
  const twoW1: number = 0 * w0 + 2 * w1;
  const twoWT0: number = twoW0 * native;
  const twoWT1: number = twoW1 * native + twoW0 * 0;
  const mid0: number = twoWT0 * s;
  const mid1: number = twoWT1 * s + twoWT0 * 0;
  const s2: number = s * s;
  const t2: number = native * native;
  const left0: number = s2 + mid0;
  const left1: number = 0 + mid1;
  const right0: number = mid0 + t2;
  const right1: number = mid1 + 0;
  const den0: number = left0 + t2;
  const den1: number = left1 + 0;

  // restorePoint(AD, basis)
  const numX0: number = A0 * left0;
  const numX1: number = A1 * left0 + A0 * left1;
  const qX0: number = numX0 / den0;
  const qX1: number = (numX1 - qX0 * den1) / den0;
  let px0: number = qX0 * scale;
  let px1: number = qX1 * scale + qX0 * 0;

  const numY0: number = B0 * right0;
  const numY1: number = B1 * right0 + B0 * right1;
  const qY0: number = numY0 / den0;
  const qY1: number = (numY1 - qY0 * den1) / den0;
  let py0: number = qY0 * scale;
  let py1: number = qY1 * scale + qY0 * 0;

  // velocity(AD, basis.a, basis.b, w, native) primal values only
  const vx: number = ((2 * A0 * native * (s + w0 * native)) / den0) / den0;
  const vy: number = ((2 * B0 * s * (native + w0 * s)) / den0) / den0;
  const vScale: number = Math.max(Math.abs(vx), Math.abs(vy));
  const vxN: number = vx / vScale;
  const vyN: number = vy / vScale;
  const vLen: number = vScale * Math.sqrt(vxN * vxN + vyN * vyN);
  let tx0: number = (0 - vx) / vLen;
  let ty0: number = vy / vLen;

  // orient(AD, geometry, ray.reverse)
  if (ray.reverse) {
    const tmpP0: number = px0;
    const tmpP1: number = px1;
    px0 = py0;
    px1 = py1;
    py0 = tmpP0;
    py1 = tmpP1;
    const tmpT0: number = tx0;
    tx0 = 0 - ty0;
    ty0 = 0 - tmpT0;
  }

  // lift(reading) first-order normal shape derivative only
  const length: number = hypotBinary64(px0, py0);
  const ex: number = px0 / length;
  const ey: number = py0 / length;
  const nx: number = ty0;
  const ny: number = -tx0;
  const denom: number = nx * ex + ny * ey;
  if (length <= 0 || denom <= 0)
    return refuseGeometry(
      "measurement",
      "The section field has no positive point norm and outward ray denominator.",
      { value: { length, denominator: denom } },
    );
  const first: number = (nx * px1 + ny * py1) / denom;
  return {
    success: true,
    value: [ray.radial[0], first, ray.radial[1]],
  };
}
