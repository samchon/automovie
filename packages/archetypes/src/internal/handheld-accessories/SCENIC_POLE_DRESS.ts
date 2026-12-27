import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

/** What the wood of a carried banner or standard shows: shod poles with finials and ball ends. */
export const SCENIC_POLE_DRESS: readonly IDetailForm.Row[] = [
  [
    /^(leftPole|rightPole|shaft)$/,
    turnedForm([
      [0.7, 0],
      [1.1, 0, 0.4],
      [1.12, 0, 3],
      [1.06, 0, 3.1],
      [1, 0, 3.1],
      [1, 1, -2.6],
      [1.18, 1, -2.5],
      [1.18, 1, -2.2],
      [0.9, 1, -2.1],
      [1.1, 1, -1.7],
      [1.2, 1, -1.1],
      [1.05, 1, -0.5],
      [0.7, 1, -0.12],
      [0.25, 1],
    ]),
  ],
  [/^crossbar$/, PROP_DRESSES.ballEnded],
];
