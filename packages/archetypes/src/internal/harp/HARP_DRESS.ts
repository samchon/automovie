import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { easedForm } from "../detail-forms/easedForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** Sixteen hollow flutes between narrow lands. */
const SHAFT: IDetailForm.Dress = ribbedForm(
  16,
  [
    [0, 1],
    [0.2, 1],
    [0.32, 0.4],
    [0.5, 0],
    [0.7, 0],
    [0.88, 0.4],
  ],
  [
    [0, 0.9, 0.9],
    [0.08, 0.9, 0.9],
    [0.1, 0.82, 0.92],
    [0.9, 0.82, 0.92],
    [0.92, 0.9, 0.9],
    [1, 0.9, 0.9],
  ],
);

/** A turned base from its square-edged plinth up to the shaft. */
const BASE: IDetailForm.Dress = turnedForm([
  [1, 0],
  [1, 0.26],
  [0.94, 0.3],
  [0.97, 0.38],
  [1, 0.46],
  [0.97, 0.54],
  [0.84, 0.6],
  [0.78, 0.7],
  [0.82, 0.8],
  [0.86, 0.86],
  [0.82, 0.92],
  [0.7, 1],
]);
const CAPITAL: IDetailForm.Dress = turnedForm([
  [0.7, 0],
  [0.82, 0.05],
  [0.84, 0.12],
  [0.78, 0.18],
  [0.74, 0.3],
  [0.78, 0.48],
  [0.9, 0.66],
  [0.98, 0.72],
  [1, 0.76],
  [1, 1],
]);

/** What high detail shows of a harp. */
export const HARP_DRESS: readonly IDetailForm.Row[] = [
  // The curved neck with its bends smoothed and its edges rounded over.
  [/^neck$/, workedEdge("z", [[0, 0.16], [0.05, 0.07], [0.16, 0], [0.84, 0], [0.95, 0.07], [1, 0.16]], 0.3)],
  // A plinth with a stepped and hollowed upper edge.
  [/^foot$/, edgedForm("y", "y", 0.12, [
    [0, 0.02], [0.04, 0], [0.42, 0], [0.44, 0.08], [0.54, 0.09], [0.62, 0.14], [0.7, 0.24], [0.78, 0.26], [0.8, 0.3],
    [0.96, 0.3], [1, 0.34],
  ])],
  [/^pillar$/, piecedForm(
    { dress: SHAFT, size: [1, [1, -0.4], 1] },
    { dress: BASE, size: [1.3, [0, 1.3], 1.3], at: [0, [-0.5, 0.65], 0] },
    { dress: CAPITAL, size: [1.3, [0, 1.4], 1.3], at: [0, [0.5, -0.7], 0] },
  )],
  [/^neckBlock$/, roundedBox(0.15)],
  // The key turns the square end, and the string winds round the other.
  [/Pin$/, piecedForm(
    { dress: ROUND_DRESSES.bar, size: [0.8, 1, 0.8] },
    { dress: easedForm(0.12), size: [0.96, [0, 2.4], 0.96], at: [0, [-0.5, 1.2], 0] },
    { dress: ROUND_DRESSES.bar, size: [1, [0, 0.6], 1], at: [0, [0.5, -0.3], 0] },
  )],
];
