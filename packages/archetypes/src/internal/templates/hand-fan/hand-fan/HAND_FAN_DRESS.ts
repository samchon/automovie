import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";

/** A paddle fan's turned handle and bound rim, and the two heads of a folding fan's rivet. */
export const HAND_FAN_DRESS: readonly IDetailForm.Row[] = [
  [
    /^rivet$/,
    turnedForm([
      [1.1, 0],
      [1.6, 0.006],
      [1.7, 0.012],
      [1.7, 0.022],
      [1, 0.023],
      [1, 0.977],
      [1.7, 0.978],
      [1.7, 0.988],
      [1.6, 0.994],
      [1.1, 1],
    ]),
  ],
  [
    /^handle$/,
    turnedForm([
      [0.6, 0],
      [0.9, 0.02],
      [1, 0.06],
      [0.96, 0.18],
      [0.8, 0.45],
      [0.82, 0.7],
      [0.96, 0.88],
      [1, 0.95],
      [0.9, 1],
    ]),
  ],
  [/^blade$/, ROUND_DRESSES.rimmedDisc],
];
