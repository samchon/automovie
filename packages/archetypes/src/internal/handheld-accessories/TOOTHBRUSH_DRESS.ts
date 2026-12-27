import type { IDetailForm } from "../detail-forms/IDetailForm";
import { cornered } from "../detail-forms/cornered";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** What a toothbrush shows: a swelled handle that thins to its neck, and a head round at its corners. */
export const TOOTHBRUSH_DRESS: readonly IDetailForm.Row[] = [
  [
    /^handle$/,
    turnedForm([
      [0.5, 0],
      [0.76, 0.01],
      [0.9, 0.035],
      [0.98, 0.09],
      [0.94, 0.2],
      [0.86, 0.3],
      [0.9, 0.38],
      [1, 0.48],
      [0.98, 0.56],
      [0.8, 0.66],
      [0.6, 0.76],
      [0.48, 0.86],
      [0.46, 1],
    ]),
  ],
  [
    /^head$/,
    slabForm("y", cornered(0.24, 0.55), [
      [0, 0.88],
      [0.16, 0.96],
      [0.4, 1],
      [0.86, 1],
      [1, 0.96],
    ]),
  ],
];
