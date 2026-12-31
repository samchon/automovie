import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";

/** Grips on the crossbar, a barrel with rolled ends, ribbed footrests and a rubber foot with a tread. */
export const POGO_STICK_DRESS: readonly IDetailForm.Row[] = [
  [/^barrel$/, ROUND_DRESSES.easedRing],
  [/^(stem|shaft)$/, ROUND_DRESSES.bar],
  [/^handle$/, APPARATUS_DRESSES.twoGrips],
  [/Pedal$/, APPARATUS_DRESSES.treadY],
  [
    /^foot$/,
    turnedForm([
      [0.86, 0],
      [0.96, 0.08],
      [1, 0.2],
      [0.93, 0.24],
      [0.93, 0.32],
      [1, 0.36],
      [1, 0.5],
      [0.93, 0.54],
      [0.93, 0.62],
      [0.98, 0.66],
      [0.86, 0.9],
      [0.72, 1],
    ]),
  ],
];
