import type { IDetailForm } from "../detail-forms/IDetailForm";
import { grooves } from "../detail-forms/grooves";
import { ringForm } from "../detail-forms/ringForm";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

/** A selfie stick's rubber grip, ringed below its shutter button, and that button. */
export const SELFIE_STICK_DRESS: readonly IDetailForm.Row[] = [
  [
    /^gripBody$/,
    ringForm([
      [0.6, 0],
      [1, 0.012],
      [1, 0.05],
      ...grooves(0.07, 0.48, 9, 0.72),
      [1, 0.94],
      [0.9, 0.97],
      [0.6, 1],
      [0, 1],
      [0, 0],
    ]),
  ],
  [/^shutterCap$/, PROP_DRESSES.button],
];
