import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ribbedForm } from "../detail-forms/ribbedForm";

/** A sawn round in its bark, whose ridges stand unevenly round it between the two cuts. */
export const CHOPPING_BLOCK_DRESS: readonly IDetailForm.Row[] = [
  [
    /^round$/,
    ribbedForm(
      7,
      [
        [0, 1],
        [0.09, 0.7],
        [0.15, 0.05],
        [0.2, 0],
        [0.26, 0.8],
        [0.38, 0.95],
        [0.44, 0.3],
        [0.48, 0.25],
        [0.54, 0.85],
        [0.68, 1],
        [0.76, 0.6],
        [0.8, 0.1],
        [0.84, 0.15],
        [0.9, 0.9],
      ],
      [
        [0, 0.94, 0.97],
        [0.03, 0.95, 1],
        [0.97, 0.95, 1],
        [1, 0.94, 0.97],
      ],
    ),
  ],
];
