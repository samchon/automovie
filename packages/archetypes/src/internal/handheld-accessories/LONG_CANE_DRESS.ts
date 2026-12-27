import type { IDetailForm } from "../detail-forms/IDetailForm";
import { grooves } from "../detail-forms/grooves";
import { turnedForm } from "../detail-forms/turnedForm";

/** What a long cane shows: its marshmallow tip and its tapered golf grip with a cap. */
export const LONG_CANE_DRESS: readonly IDetailForm.Row[] = [
  [
    /^shaft$/,
    turnedForm([
      [1.1, 0],
      [1.6, 0, 0.3],
      [1.85, 0, 1],
      [1.85, 0, 2.6],
      [1.6, 0, 3.6],
      [1.1, 0, 4.1],
      [1, 0, 4.1],
      [1, 1],
    ]),
  ],
  [
    /^handle$/,
    turnedForm([
      [0.72, 0],
      [0.8, 0.015],
      ...grooves(0.06, 0.8, 12, 0.8, 0.86),
      [0.94, 0.86],
      [1, 0.94],
      [1, 0.985],
      [0.86, 1],
    ]),
  ],
];
