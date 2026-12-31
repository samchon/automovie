import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** What the wood of a carried banner or standard shows: shod poles with finials and ball ends. */
export const SCENIC_POLE_DRESS: readonly IDetailForm.Row[] = [
  [
    /^(leftPole|rightPole|shaft)$/,
    turnedForm([
      // Leave the shaft at the grip diameter and turn necks behind the shoe and finial.
      [0.7, 0],
      [1, 0, 0.4],
      [1, 0, 3],
      [0.84, 0, 3.1],
      [1, 0, 3.3],
      [1, 1, -2.8],
      [0.85, 1, -2.6],
      [1, 1, -2.5],
      [1, 1, -2.2],
      [0.72, 1, -2.1],
      [0.92, 1, -1.7],
      [1, 1, -1.1],
      [0.88, 1, -0.5],
      [0.58, 1, -0.12],
      [0.21, 1],
    ]),
  ],
  [
    /^crossbar$/,
    turnedForm([
      [0, 0], [0.6, 0, 0.2], [1, 0, 1], [0.6, 0, 1.8], [1, 0, 2],
      [1, 1, -2], [0.6, 1, -1.8], [1, 1, -1], [0.6, 1, -0.2], [0, 1],
    ]),
  ],
];
