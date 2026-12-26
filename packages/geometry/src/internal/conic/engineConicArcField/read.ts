import type { IAutoMovieGeometryError } from "@automovie/interface";

import type { IAutoMovieConicArc } from "../../../geometry/curve/IAutoMovieConicArc";
import type { IAutoMovieConicArcField } from "../../../geometry/curve/IAutoMovieConicArcField";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/** Read quadratic source partials at an already selected numeric clock. */
export function read(
  extents: readonly [
    IAutoMovieConicFieldJet.IJet,
    IAutoMovieConicFieldJet.IJet,
  ],
  shoulder: IAutoMovieConicFieldJet.IJet,
  ray: IAutoMovieConicArc.IRay,
): IAutoMovieConicArcField.IRead {
  const native: number | null = ray.native;
  const invalidFirst: boolean = !(extents[0][0] > 0);
  const invalidSecond: boolean = !(extents[1][0] > 0);
  const invalidShoulder: boolean = !(shoulder[0] > 0 && shoulder[0] < 1);
  if (native === null || invalidFirst || invalidSecond || invalidShoulder) {
    const errors: IAutoMovieGeometryError[] = [];
    function invalid(path: string, value: unknown, reason: string): void {
      errors.push(
        ...refuseGeometry("measurement", reason, { path, value }).errors,
      );
    }
    if (native === null)
      invalid("$input.ray.native", native, "The conic ray needs a selected native clock.");
    if (invalidFirst)
      invalid("$input.extents[0]", extents[0], "The first conic extent must be positive.");
    if (invalidSecond)
      invalid("$input.extents[1]", extents[1], "The second conic extent must be positive.");
    if (invalidShoulder)
      invalid("$input.shoulder", shoulder, "The conic shoulder must lie inside (0,1).");
    return { success: false, value: null, errors };
  }

  const a: IAutoMovieConicFieldJet.IJet = extents[ray.reverse ? 1 : 0];
  const b: IAutoMovieConicFieldJet.IJet = extents[ray.reverse ? 0 : 1];

  // weight(AD, shoulder): r / (1 - r)
  const r0: number = shoulder[0];
  const r1: number = shoulder[1];
  const r2: number = shoulder[2];
  const r3: number = shoulder[3];
  const r4: number = shoulder[4];
  const r5: number = shoulder[5];
  const omr0: number = 1 - r0;
  const omr1: number = 0 - r1;
  const omr2: number = 0 - r2;
  const omr3: number = 0 - r3;
  const omr4: number = 0 - r4;
  const omr5: number = 0 - r5;
  const w0: number = r0 / omr0;
  const w1: number = (r1 - w0 * omr1) / omr0;
  const w2: number = (r2 - w0 * omr2) / omr0;
  const w3: number = (r3 - 2 * w1 * omr1 - w0 * omr3) / omr0;
  const w4: number = (r4 - w1 * omr2 - w2 * omr1 - w0 * omr4) / omr0;
  const w5: number = (r5 - 2 * w2 * omr2 - w0 * omr5) / omr0;

  // pointBasis(AD, a, b, w, constant(native))
  const scale: number = Math.max(Math.abs(a[0]), Math.abs(b[0]));
  const A0: number = a[0] / scale;
  const A1: number = a[1] / scale;
  const A2: number = a[2] / scale;
  const A3: number = a[3] / scale;
  const A4: number = a[4] / scale;
  const A5: number = a[5] / scale;
  const B0: number = b[0] / scale;
  const B1: number = b[1] / scale;
  const B2: number = b[2] / scale;
  const B3: number = b[3] / scale;
  const B4: number = b[4] / scale;
  const B5: number = b[5] / scale;

  const t: number = native;
  const s: number = 1 - t;
  const s2: number = s * s;
  const t2: number = t * t;
  const m0: number = 2 * w0 * t * s;
  const m1: number = 2 * w1 * t * s;
  const m2: number = 2 * w2 * t * s;
  const m3: number = 2 * w3 * t * s;
  const m4: number = 2 * w4 * t * s;
  const m5: number = 2 * w5 * t * s;
  const l0: number = s2 + m0;
  const rt0: number = m0 + t2;
  const d0: number = l0 + t2;

  // restorePoint(AD, basis): ((A * left) / denom) * scale and ((B * right) / denom) * scale
  const al0: number = A0 * l0;
  const al1: number = A1 * l0 + A0 * m1;
  const al2: number = A2 * l0 + A0 * m2;
  const al3: number = A3 * l0 + 2 * A1 * m1 + A0 * m3;
  const al4: number = A4 * l0 + A1 * m2 + A2 * m1 + A0 * m4;
  const al5: number = A5 * l0 + 2 * A2 * m2 + A0 * m5;
  const qx0: number = al0 / d0;
  const qx1: number = (al1 - qx0 * m1) / d0;
  const qx2: number = (al2 - qx0 * m2) / d0;
  const qx3: number = (al3 - 2 * qx1 * m1 - qx0 * m3) / d0;
  const qx4: number = (al4 - qx1 * m2 - qx2 * m1 - qx0 * m4) / d0;
  const qx5: number = (al5 - 2 * qx2 * m2 - qx0 * m5) / d0;
  const px: IAutoMovieConicFieldJet.IJet = [
    qx0 * scale,
    qx1 * scale,
    qx2 * scale,
    qx3 * scale,
    qx4 * scale,
    qx5 * scale,
  ];

  const br0: number = B0 * rt0;
  const br1: number = B1 * rt0 + B0 * m1;
  const br2: number = B2 * rt0 + B0 * m2;
  const br3: number = B3 * rt0 + 2 * B1 * m1 + B0 * m3;
  const br4: number = B4 * rt0 + B1 * m2 + B2 * m1 + B0 * m4;
  const br5: number = B5 * rt0 + 2 * B2 * m2 + B0 * m5;
  const qy0: number = br0 / d0;
  const qy1: number = (br1 - qy0 * m1) / d0;
  const qy2: number = (br2 - qy0 * m2) / d0;
  const qy3: number = (br3 - 2 * qy1 * m1 - qy0 * m3) / d0;
  const qy4: number = (br4 - qy1 * m2 - qy2 * m1 - qy0 * m4) / d0;
  const qy5: number = (br5 - 2 * qy2 * m2 - qy0 * m5) / d0;
  const py: IAutoMovieConicFieldJet.IJet = [
    qy0 * scale,
    qy1 * scale,
    qy2 * scale,
    qy3 * scale,
    qy4 * scale,
    qy5 * scale,
  ];

  // velocity / norm / tangent only require value + first partials [0, 1, 2].
  const sw0: number = s + w0 * t;
  const sw1: number = w1 * t;
  const sw2: number = w2 * t;
  const at0: number = 2 * A0 * t;
  const at1: number = 2 * A1 * t;
  const at2: number = 2 * A2 * t;
  const nx0: number = at0 * sw0;
  const nx1: number = at1 * sw0 + at0 * sw1;
  const nx2: number = at2 * sw0 + at0 * sw2;
  const vx10: number = nx0 / d0;
  const vx11: number = (nx1 - vx10 * m1) / d0;
  const vx12: number = (nx2 - vx10 * m2) / d0;
  const spx0: number = vx10 / d0;
  const spx1: number = (vx11 - spx0 * m1) / d0;
  const spx2: number = (vx12 - spx0 * m2) / d0;

  const tw0: number = t + w0 * s;
  const tw1: number = w1 * s;
  const tw2: number = w2 * s;
  const bs0: number = 2 * B0 * s;
  const bs1: number = 2 * B1 * s;
  const bs2: number = 2 * B2 * s;
  const ny0: number = bs0 * tw0;
  const ny1: number = bs1 * tw0 + bs0 * tw1;
  const ny2: number = bs2 * tw0 + bs0 * tw2;
  const vy10: number = ny0 / d0;
  const vy11: number = (ny1 - vy10 * m1) / d0;
  const vy12: number = (ny2 - vy10 * m2) / d0;
  const spy0: number = vy10 / d0;
  const spy1: number = (vy11 - spy0 * m1) / d0;
  const spy2: number = (vy12 - spy0 * m2) / d0;

  const vScale: number = Math.max(Math.abs(spx0), Math.abs(spy0));
  const ux0: number = spx0 / vScale;
  const ux1: number = spx1 / vScale;
  const ux2: number = spx2 / vScale;
  const uy0: number = spy0 / vScale;
  const uy1: number = spy1 / vScale;
  const uy2: number = spy2 / vScale;
  const sq0: number = ux0 * ux0 + uy0 * uy0;
  const sq1: number = ux1 * ux0 + ux0 * ux1 + (uy1 * uy0 + uy0 * uy1);
  const sq2: number = ux2 * ux0 + ux0 * ux2 + (uy2 * uy0 + uy0 * uy2);
  const root0: number = Math.sqrt(sq0);
  const twoRoot0: number = 2 * root0;
  const root1: number = sq1 / twoRoot0;
  const root2: number = sq2 / twoRoot0;
  const len0: number = vScale * root0;
  const len1: number = vScale * root1;
  const len2: number = vScale * root2;

  const negSpx0: number = 0 - spx0;
  const negSpx1: number = 0 - spx1;
  const negSpx2: number = 0 - spx2;
  const tx0: number = negSpx0 / len0;
  const tx1: number = (negSpx1 - tx0 * len1) / len0;
  const tx2: number = (negSpx2 - tx0 * len2) / len0;
  const ty0: number = spy0 / len0;
  const ty1: number = (spy1 - ty0 * len1) / len0;
  const ty2: number = (spy2 - ty0 * len2) / len0;

  return {
    success: true,
    value: {
      point: ray.reverse ? [py, px] : [px, py],
      tangent: ray.reverse
        ? [
            [0 - ty0, 0 - ty1, 0 - ty2],
            [0 - tx0, 0 - tx1, 0 - tx2],
          ]
        : [
            [tx0, tx1, tx2],
            [ty0, ty1, ty2],
          ],
      radial: [ray.radial[0], ray.radial[1], ray.radial[2]],
      logCurvature: ray.logCurvature,
    },
  };
}
