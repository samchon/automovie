import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** What a lipstick shows: the turning ring, the case with its lip and the cap. */
export const LIPSTICK_DRESS: readonly IDetailForm.Row[] = [
  [
    /^base$/,
    turnedForm([
      [0.86, 0],
      [0.96, 0, 0.04],
      [1, 0, 0.12],
      [1, 1, -0.1],
      [0.95, 1, -0.06],
      [0.95, 1],
    ]),
  ],
  [
    /^case$/,
    ringForm([
      [0.6, 0],
      [1, 0, 0.3],
      [1, 1, -0.3],
      [0.7, 1],
      [0.2, 1],
      [0, 1, -0.2],
      [0, 0],
    ]),
  ],
  [
    /^cap$/,
    ringForm([
      [0.7, 0],
      [1, 0, 0.3],
      [1, 1],
      [0, 1],
      [0, 0],
    ]),
  ],
  [
    /^capEnd$/,
    turnedForm([
      [1, 0],
      [1, 1, -0.24],
      [0.93, 1, -0.07],
      [0.76, 1],
    ]),
  ],
];
