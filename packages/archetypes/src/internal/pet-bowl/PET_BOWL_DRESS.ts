import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The floor of a bowl or a scoop, whose lower edge is round. */
export const PET_BOWL_DRESS: readonly IDetailForm.Row[] = [
  [
    /^floor$/,
    turnedForm([
      [0, 0],
      [0.95, 0],
      [0.982, 0.16],
      [1, 0.5],
      [1, 1],
      [0, 1],
    ]),
  ],
];
