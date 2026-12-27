import type { IDetailForm } from "../detail-forms/IDetailForm";
import { plateForm } from "../detail-forms/plateForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** What a diving plug shows beside its body: a spoon-shaped lip and barbed hook points. */
export const LURE_DRESS: readonly IDetailForm.Row[] = [
  [
    /^lip$/,
    plateForm("z", [
      [0.5, 1],
      [-0.5, 1],
      [-0.86, 0.5],
      [-1, 0],
      [-0.94, -0.44],
      [-0.7, -0.8],
      [-0.36, -0.97],
      [0, -1],
      [0.36, -0.97],
      [0.7, -0.8],
      [0.94, -0.44],
      [1, 0],
      [0.86, 0.5],
    ]),
  ],
  [
    /HookPoint$/,
    turnedForm([
      [1, 0],
      [0.9, 0.74],
      [0.8, 0.76],
      [1.5, 0.78],
      [0.7, 0.88],
      [0.1, 1],
    ]),
  ],
];
