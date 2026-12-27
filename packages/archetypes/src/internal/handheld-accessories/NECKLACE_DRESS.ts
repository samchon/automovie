import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";

/** What a necklace shows on its rigid parts: a rimmed pendant and a clasp with a swelled body. */
export const NECKLACE_DRESS: readonly IDetailForm.Row[] = [
  [/^pendant$/, ROUND_DRESSES.rimmedDisc],
  [
    /^claspBody$/,
    turnedForm([
      [0.5, 0],
      [0.62, 0.04],
      [0.62, 0.12],
      [0.8, 0.18],
      [1, 0.34],
      [1, 0.6],
      [0.84, 0.8],
      [0.6, 0.86],
      [0.6, 0.96],
      [0.5, 1],
    ]),
  ],
];
