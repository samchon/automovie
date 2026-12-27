import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { slabForm } from "../detail-forms/slabForm";

const SHEET = easedForm(0.2);

/** Sheet rolled over from the wall at one side to a thin edge over the feed. */
const LIP: IDetailForm.Outline = [
  [-1, -0.8],
  [-0.8, -1],
  [1, -1],
  [1, 0],
  [0.95, 0.5],
  [0.82, 0.86],
  [0.6, 1],
  [-0.86, 1],
  [-1, 0.5],
];

const lip = (outline: IDetailForm.Outline): IDetailForm.Dress => slabForm(
  "z",
  outline,
  [
    [0, 1],
    [1, 1],
  ],
);

/** A stepped foot plate and the rolled lips of a magazine. */
export const MAGAZINE_DRESS: readonly IDetailForm.Row[] = [
  [
    /^basePlate$/,
    edgedForm("y", "x", 0.16, [
      [0, 0.05],
      [0.2, 0],
      [0.62, 0],
      [0.7, 0.04],
      [1, 0.04],
    ]),
  ],
  [/^(back|left|right)Wall$/, SHEET],
  [/^leftLip$/, lip(LIP)],
  [/^rightLip$/, lip([...LIP].reverse().map(([u, v]) => [-u, v] as const))],
];
