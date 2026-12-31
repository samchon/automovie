import type { IDetailForm } from "../detail-forms/IDetailForm";
import { slabForm } from "../detail-forms/slabForm";

/** Two vanes and more are cut alike: high behind, low where they leave the shaft. */
export const FEATHER: IDetailForm.Row = [
  /^vane\d*$/,
  slabForm(
    "x",
    [
      [-1, -1],
      [1, -1],
      [0.92, -0.86],
      [0.7, -0.4],
      [0.35, 0.15],
      [-0.1, 0.62],
      [-0.5, 0.92],
      [-0.72, 1],
      [-0.88, 0.8],
      [-0.97, 0.35],
    ],
    [
      [0, 0.98],
      [0.3, 1],
      [0.7, 1],
      [1, 0.98],
    ],
  ),
];
