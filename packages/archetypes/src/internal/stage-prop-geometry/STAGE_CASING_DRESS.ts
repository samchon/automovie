import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The rim with its cut edges and the round inset in its foot. The other parts are turned as they are. */
export const STAGE_CASING_DRESS: readonly IDetailForm.Row[] = [
  [
    /^rim$/,
    turnedForm([
      [0, 0.06],
      [0.4, 0.06],
      [0.42, 0.25],
      [0.45, 0.25],
      [0.47, 0],
      [0.9, 0],
      [1, 0.3],
      [1, 0.8],
      [0.95, 1],
      [0, 1],
    ]),
  ],
];
