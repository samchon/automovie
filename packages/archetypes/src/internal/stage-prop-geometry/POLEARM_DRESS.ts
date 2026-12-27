import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A planed shaft whose two ends are rounded over. */
export const POLEARM_DRESS: readonly IDetailForm.Row[] = [
  [
    /^shaft$/,
    turnedForm([
      [0, 0],
      [0.6, 0],
      [0.86, 0, 0.1],
      [0.97, 0, 0.28],
      [1, 0, 0.5],
      [1, 1, -0.5],
      [0.97, 1, -0.28],
      [0.86, 1, -0.1],
      [0.6, 1],
      [0, 1],
    ]),
  ],
];
