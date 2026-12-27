import type { IDetailForm } from "../detail-forms/IDetailForm";
import { plateForm } from "../detail-forms/plateForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A trail whose end is rounded under, cheeks that fall behind the trunnions, and a shouldered axle. */
export const FIELD_GUN_DRESS: readonly IDetailForm.Row[] = [
  [
    /^trail$/,
    plateForm(
      "x",
      [
        [-1, -0.72],
        [-0.7, -0.9],
        [-0.1, -1],
        [0.7, -1],
        [1, -0.94],
        [1, 1],
        [-1, 1],
      ],
      [],
      { inset: 0.03, run: 0.06 },
    ),
  ],
  [
    /^cheek-/,
    plateForm(
      "x",
      [
        [-1, -1],
        [0.2, -1],
        [0.5, -0.86],
        [0.68, -0.5],
        [0.8, -0.1],
        [0.96, 0.2],
        [1, 0.3],
        [1, 0.94],
        [0.94, 1],
        [-1, 1],
      ],
      [],
      { inset: 0.03, run: 0.12 },
    ),
  ],
  [
    /^axle$/,
    turnedForm([
      [0, 0],
      [0.62, 0],
      [0.68, 0.004],
      [0.7, 0.02],
      [0.78, 0.1],
      [0.92, 0.16],
      [1, 0.165],
      [1, 0.835],
      [0.92, 0.84],
      [0.78, 0.9],
      [0.7, 0.98],
      [0.68, 0.996],
      [0.62, 1],
      [0, 1],
    ]),
  ],
];
