import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { ringForm } from "../detail-forms/ringForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";

/** A round clamshell: a lid that swells, a groove where both halves meet and a pressed pan. */
export const CLAMSHELL_DRESS: readonly IDetailForm.Row[] = [
  [
    /^baseFloor$/,
    turnedForm([
      [0.93, 0],
      [0.96, 0.05],
      [0.985, 0.18],
      [1, 0.42],
      [1, 1],
    ]),
  ],
  [
    /^baseRim$/,
    ringForm([
      [1, 0],
      [1, 0.86],
      [0.94, 0.96],
      [0.84, 1],
      [0, 1],
      [0, 0],
    ]),
  ],
  [
    /^lidRim$/,
    ringForm([
      [0.84, 0],
      [0.94, 0.04],
      [1, 0.14],
      [1, 1],
      [0, 1],
      [0, 0],
    ]),
  ],
  [
    /^lidCover$/,
    turnedForm([
      [1, 0],
      [1, 0.5],
      [0.985, 0.76],
      [0.95, 0.9],
      [0.86, 0.975],
      [0.7, 1],
    ]),
  ],
  [
    /^pan$/,
    turnedForm([
      [1, 0],
      [1, 0.9],
      [0.99, 1],
      [0.965, 1],
      [0.955, 0.8],
      [0, 0.8],
    ]),
  ],
  [/^hinge(Left|Right|Lid)$/, ROUND_DRESSES.bar],
  [/^tab$/, roundedBox(0.3)],
];
