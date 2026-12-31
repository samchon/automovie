import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** Which form draws each part of the balance apparatus. */
export const BALANCE_DRESSES = {
  balanceBeam: [
    // Round along every edge, with a softer roll on the padded ends. The unit is the widest middle.
    [/^beam$/, workedEdge("x", [[0, 0], [1, 0]], 0.12)],
    [/^pad-/, workedEdge("x", [[0, 0.09], [0.06, 0.03], [0.16, 0], [0.84, 0], [0.94, 0.03], [1, 0.09]], 0.12)],
    [/^foot-/, APPARATUS_DRESSES.sheetY], [/^stand-/, APPARATUS_DRESSES.tubeY], [/^brace-/, ROUND_DRESSES.bar],
  ],
  /** Two joints in the pole, a wrapped length for each hand and a plug in either end. */
  balancePole: [[/^pole$/, turnedForm([
    [0.7, 0], [0.7, 0, 0.1], [0.92, 0, 0.1], [0.94, 0, 0.3], [0.94, 0.3], [0.99, 0.301], [0.99, 0.31], [0.94, 0.311],
    [0.94, 0.42], [1, 0.421],
    ...Array.from({ length: 8 }, (_, ring): IDetailForm.Meridian<IDetailForm.Length<never>> =>
      [[1, sum<never>(0.43, scaled<never>(0.018, ring))], [0.95, sum<never>(0.433, scaled<never>(0.018, ring))], [1, sum<never>(0.436, scaled<never>(0.018, ring))]]).flat(),
    [1, 0.579], [0.94, 0.58],
    [0.94, 0.689], [0.99, 0.69], [0.99, 0.699], [0.94, 0.7], [0.94, 1, -0.3], [0.92, 1, -0.1], [0.7, 1, -0.1], [0.7, 1],
  ])]],
  stilt: [
    [/^platform$/, APPARATUS_DRESSES.treadY], [/^brace$/, ROUND_DRESSES.bar], [/^cuff$/, ROUND_DRESSES.easedRing],
    [/^strap$/, workedEdge("z", [[0, 0.012], [0.016, 0], [0.984, 0], [1, 0.012]])],
    [/^pole$/, turnedForm([
      [0.94, 0], [1, 0.006], [1, 0.06], [0.96, 0.068], [0.84, 0.068],
      [0.84, 0.94], [0.94, 0.94], [1, 0.946], [1, 1],
    ])],
  ],
  tightrope: [[/^wire$/, ROUND_DRESSES.bar], [/^post-/, APPARATUS_DRESSES.cappedPost]],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
