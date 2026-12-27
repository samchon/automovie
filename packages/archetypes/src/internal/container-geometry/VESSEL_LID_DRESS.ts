import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The rolled edge of a lid's plate and its turned knob on a waisted stem. */
export const VESSEL_LID_DRESS: readonly IDetailForm.Row[] = [
  [
    /^lid$/,
    turnedForm([
      [0.97, 0],
      [0.99, 0.15],
      [1, 0.4],
      [1, 0.6],
      [0.99, 0.85],
      [0.97, 1],
    ]),
  ],
  [
    /^lid-stem$/,
    turnedForm([
      [1, 0],
      [0.86, 0.15],
      [0.76, 0.38],
      [0.76, 0.62],
      [0.86, 0.85],
      [1, 1],
    ]),
  ],
  [
    /^lid-knob$/,
    turnedForm([
      [0.6, 0],
      [0.82, 0.08],
      [0.97, 0.25],
      [1, 0.5],
      [0.95, 0.7],
      [0.8, 0.86],
      [0.55, 0.96],
      [0.25, 1],
    ]),
  ],
];
