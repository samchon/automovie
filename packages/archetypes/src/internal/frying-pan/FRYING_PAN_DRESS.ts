import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The base of a skillet, which stands on a ring and has a round edge. */
export const FRYING_PAN_DRESS: readonly IDetailForm.Row[] = [
  [
    /^floor$/,
    turnedForm([
      [0, 0.25],
      [0.82, 0.25],
      [0.84, 0],
      [0.985, 0],
      [0.996, 0.2],
      [1, 0.6],
      [1, 1],
      [0, 1],
    ]),
  ],
];
