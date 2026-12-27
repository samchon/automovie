import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { plateForm } from "../detail-forms/plateForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** How a sawn foot breaks its edges at both sides. */
const SAWN = { inset: 0.015, run: 0.06 } as const;

/** A post with a cut head, feet whose free ends are sloped, and braces with broken edges. */
export const PELL_DRESS: readonly IDetailForm.Row[] = [
  [
    /^post$/,
    turnedForm([
      [0, 0],
      [0.96, 0],
      [1, 0, 0.04],
      [1, 1, -0.3],
      [0.97, 1, -0.2],
      [0.8, 1, -0.02],
      [0.76, 1],
      [0, 1],
    ]),
  ],
  [
    /^footLeft$/,
    plateForm(
      "z",
      [
        [-1, -1],
        [1, -1],
        [1, 0.1],
        [0.9, 1],
        [-1, 1],
      ],
      [],
      SAWN,
    ),
  ],
  [
    /^footRight$/,
    plateForm(
      "z",
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-0.9, 1],
        [-1, 0.1],
      ],
      [],
      SAWN,
    ),
  ],
  [
    /^footFront$/,
    plateForm(
      "x",
      [
        [-1, -1],
        [1, -1],
        [1, 0.9],
        [0.1, 1],
        [-1, 1],
      ],
      [],
      SAWN,
    ),
  ],
  [
    /^footBack$/,
    plateForm(
      "x",
      [
        [-1, -1],
        [0.1, -1],
        [1, -0.9],
        [1, 1],
        [-1, 1],
      ],
      [],
      SAWN,
    ),
  ],
  [/^brace/, easedForm(0.08)],
];
