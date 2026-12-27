import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A moulded actuator with its lips, and a drawn can standing on its crimped valve. */
export const INHALER_DRESS: readonly IDetailForm.Row[] = [
  [
    /^foot$/,
    turnedForm([
      [0.86, 0],
      [0.94, 0.12],
      [0.99, 0.5],
      [1, 1],
    ]),
  ],
  [
    /^sleeve$/,
    ringForm([
      [1, 0],
      [1, 0.93],
      [1.35, 0.945],
      [1.4, 0.96],
      [1.4, 0.985],
      [1.3, 1],
      [0, 1],
      [0, 0],
    ]),
  ],
  [
    /^mouthpiece$/,
    ringForm([
      [1, 0],
      [1, 0.78],
      [1.3, 0.83],
      [1.4, 0.88],
      [1.4, 0.94],
      [1.2, 0.98],
      [0.8, 1],
      [0.2, 1],
      [0, 0.98],
      [0, 0],
    ]),
  ],
  [
    /^canister$/,
    turnedForm([
      [0.7, 0],
      [0.74, 0.02],
      [0.97, 0.04],
      [1, 0.05],
      [1, 0.09],
      [0.94, 0.11],
      [0.94, 0.13],
      [1, 0.17],
      [1, 1, -0.24],
      [0.96, 1, -0.08],
      [0.86, 1],
      [0.78, 1],
      [0.66, 1, -0.1],
      [0, 1, -0.16],
    ]),
  ],
];
