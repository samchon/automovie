import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import { hypotBinary64 } from "../../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * Evaluate the first-order radial jet `[r, r_s, r_phi]` for a single conic
 * quarter ray directly on stack locals without allocating the 8-slot
 * `prepare1Conic` typed arrays (used for single-phase station reads such as
 * Newton probes). Matches `evaluate1ConicPrepared` bitwise (`Object.is`).
 */
export function evaluate1ConicDirect(
  extents: readonly IAutoMovieViewSectionField.IStationJet[],
  shoulders: readonly IAutoMovieViewSectionField.IStationJet[],
  ray: IAutoMovieViewConic.IRay,
): IAutoMovieResult<
  readonly [number, number, number],
  IAutoMovieGeometryError,
  null
> {
  const q: number = ray.quarter;
  const native: number | null = ray.native;
  if (q < 0 || q >= 4 || native === null)
    return refuseGeometry(
      "measurement",
      "The section field has no supported same-geometry numeric ray descriptor.",
      { path: "$input.ray", value: ray },
    );
  const first: IAutoMovieViewSectionField.IStationJet = extents[q]!;
  const second: IAutoMovieViewSectionField.IStationJet =
    extents[q === 3 ? 0 : q + 1]!;
  const shoulder: IAutoMovieViewSectionField.IStationJet = shoulders[q]!;
  const r0: number = shoulder[0];
  const r1: number = shoulder[1];
  const oneMinusR: number = 1 - r0;
  const w0: number = r0 / oneMinusR;
  const w1: number = (r1 - w0 * (0 - r1)) / oneMinusR;
  const twoW0: number = 2 * w0;
  const twoW1: number = 0 * w0 + 2 * w1;

  const aJet: IAutoMovieViewSectionField.IStationJet = ray.reverse
    ? second
    : first;
  const bJet: IAutoMovieViewSectionField.IStationJet = ray.reverse
    ? first
    : second;
  const rawA0: number = aJet[0];
  const rawA1: number = aJet[1];
  const rawB0: number = bJet[0];
  const rawB1: number = bJet[1];
  const scale: number = Math.max(Math.abs(rawA0), Math.abs(rawB0));
  const A0: number = rawA0 / scale;
  const A1: number = (rawA1 - A0 * 0) / scale;
  const B0: number = rawB0 / scale;
  const B1: number = (rawB1 - B0 * 0) / scale;

  const s: number = 1 - native;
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

  const vx: number = ((2 * A0 * native * (s + w0 * native)) / den0) / den0;
  const vy: number = ((2 * B0 * s * (native + w0 * s)) / den0) / den0;
  const vScale: number = Math.max(Math.abs(vx), Math.abs(vy));
  const vxN: number = vx / vScale;
  const vyN: number = vy / vScale;
  const vLen: number = vScale * Math.sqrt(vxN * vxN + vyN * vyN);
  let tx0: number = (0 - vx) / vLen;
  let ty0: number = vy / vLen;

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
  const firstDeriv: number = (nx * px1 + ny * py1) / denom;
  return {
    success: true,
    value: [ray.radial[0], firstDeriv, ray.radial[1]],
  };
}
