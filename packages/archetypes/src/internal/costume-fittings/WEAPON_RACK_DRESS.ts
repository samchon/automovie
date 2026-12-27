import type { IDetailForm } from "../detail-forms/IDetailForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { plateForm } from "../detail-forms/plateForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** Turned posts between a base with a sloped foot and a rail with rounded pegs. */
export const WEAPON_RACK_DRESS: readonly IDetailForm.Row[] = [
  [
    /^base$/,
    edgedForm("y", "y", 0.1, [
      [0, 0],
      [0.45, 0],
      [0.55, 0.08],
      [0.62, 0.02],
      [1, 0.02],
    ]),
  ],
  [
    /Post$/,
    turnedForm([
      [0, 0],
      [1, 0],
      [1, 0.05],
      [0.86, 0.06],
      [0.76, 0.085],
      [0.74, 0.1],
      [0.86, 0.12],
      [0.86, 0.13],
      [0.74, 0.15],
      [0.84, 0.25],
      [0.9, 0.4],
      [0.88, 0.6],
      [0.78, 0.8],
      [0.7, 0.87],
      [0.86, 0.885],
      [0.86, 0.9],
      [0.74, 0.92],
      [0.86, 0.94],
      [1, 0.95],
      [1, 1],
      [0, 1],
    ]),
  ],
  [
    /^rail$/,
    edgedForm("x", "y", 0.12, [
      [0, 0.1],
      [0, 0, 0.1],
      [1, 0, -0.1],
      [1, 0.1],
    ]),
  ],
  [
    /^tooth$/,
    plateForm(
      "y",
      [
        [-1, -1],
        [0.3, -1],
        [0.75, -0.86],
        [1, -0.4],
        [1, 0.4],
        [0.75, 0.86],
        [0.3, 1],
        [-1, 1],
      ],
      [],
      { inset: 0.04, run: 0.06 },
    ),
  ],
];
