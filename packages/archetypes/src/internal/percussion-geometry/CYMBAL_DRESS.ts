import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";

/** The bowed plate, the cupped bell, the soft felt and the telescoping stand of a cymbal. */
export const CYMBAL_DRESS: readonly IDetailForm.Row[] = [
  [
    /^plate$/,
    turnedForm([
      [0, 0.6],
      [0.4, 0.52],
      [0.7, 0.34],
      [0.9, 0.12],
      [0.985, 0],
      [1, 0.12],
      [0.985, 0.24],
      [0.9, 0.42],
      [0.7, 0.7],
      [0.4, 0.92],
      [0.2, 1],
      [0, 1],
    ]),
  ],
  [
    /^bell$/,
    turnedForm([
      [1, 0],
      [0.97, 0.3],
      [0.88, 0.58],
      [0.72, 0.8],
      [0.5, 0.94],
      [0.25, 1],
      [0, 1],
    ]),
  ],
  [
    /^felt$/,
    turnedForm([
      [0.85, 0],
      [0.96, 0.1],
      [1, 0.3],
      [1, 0.7],
      [0.96, 0.9],
      [0.85, 1],
    ]),
  ],
  [/^mast$/, ROUND_DRESSES.telescope],
  [/^leg$/, ROUND_DRESSES.leg],
];
