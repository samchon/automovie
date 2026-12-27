import type { IDetailForm } from "../detail-forms/IDetailForm";
import { grooves } from "../detail-forms/grooves";
import { turnedForm } from "../detail-forms/turnedForm";

/** A barrel turned with rings for the fingers between two smooth ends, and a stem screwed into it. */
export const DART_DRESS: readonly IDetailForm.Row[] = [
  [
    /^barrel$/,
    turnedForm([
      [0.62, 0],
      [0.88, 0.05],
      [1, 0.12],
      ...grooves(0.16, 0.84, 14, 0.86),
      [1, 0.86],
      [0.92, 0.94],
      [0.6, 1],
    ]),
  ],
  [
    /^stem$/,
    turnedForm([
      [0.8, 0],
      [1, 0.03],
      [1, 0.8],
      [0.84, 0.82],
      [0.84, 0.86],
      [1, 0.88],
      [1, 1],
    ]),
  ],
];
