import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";

/** The wrapped cloth alone: a bundle round at its foot, broad in the middle and drawn in at the top. */
export const INFANT_DRESS: readonly IDetailForm.Row[] = [
  [
    /^bundle$/,
    carvedForm("y", [
      [0, 0.44, 0.4, 2.4],
      [0.03, 0.7, 0.62, 2.4],
      [0.1, 0.88, 0.8, 2.4],
      [0.25, 0.97, 0.93, 2.5],
      [0.5, 1, 1, 2.6],
      [0.72, 0.98, 1, 2.6],
      [0.86, 0.92, 0.94, 2.5],
      [0.95, 0.8, 0.8, 2.4],
      [1, 0.66, 0.62, 2.4],
    ]),
  ],
];
