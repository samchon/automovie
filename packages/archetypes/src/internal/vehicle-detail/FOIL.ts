import type { IDetailForm } from "../detail-forms/IDetailForm";

const UPPER: IDetailForm.Outline = [
  [0.96, 0.42],
  [0.85, 0.75],
  [0.7, 0.93],
  [0.5, 1],
  [0.2, 0.93],
  [-0.2, 0.74],
  [-0.6, 0.45],
  [-1, 0.06],
];

/** An even foil from its nose, in shares of half its chord and half its thickness. A design choice. */
export const FOIL: IDetailForm.Outline = [
  [1, 0],
  ...UPPER,
  ...[...UPPER].reverse().map(([along, thick]) => [along, -thick] as const),
];
