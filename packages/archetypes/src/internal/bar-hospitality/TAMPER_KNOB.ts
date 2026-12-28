import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The turned knob of a tamper: a waist over its collar, full under the palm and round on top. */
export const TAMPER_KNOB: IDetailForm.Dress = turnedForm([
  [0.7, 0],
  [0.72, 0.03],
  [0.63, 0.12],
  [0.583, 0.3],
  [0.6, 0.4],
  [0.75, 0.55],
  [0.93, 0.67],
  [1, 0.77],
  [0.985, 0.86],
  [0.9, 0.93],
  [0.7, 0.98],
  [0.45, 1],
]);
