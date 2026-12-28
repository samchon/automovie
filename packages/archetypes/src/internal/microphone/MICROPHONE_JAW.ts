import type { IDetailForm } from "../detail-forms/IDetailForm";
import { plateForm } from "../detail-forms/plateForm";

/** The front jaw of a clip with rounded corners. */
export const MICROPHONE_JAW: IDetailForm.Dress = plateForm("x", [
  [-0.7, -1],
  [0.7, -1],
  [0.92, -0.94],
  [1, -0.78],
  [1, 0.6],
  [0.9, 0.85],
  [0.6, 1],
  [-0.6, 1],
  [-0.9, 0.85],
  [-1, 0.6],
  [-1, -0.78],
  [-0.92, -0.94],
]);
