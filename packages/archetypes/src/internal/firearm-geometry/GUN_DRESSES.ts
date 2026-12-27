import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The outside of parts that most stage guns have. Design choices. */
export const GUN_DRESSES = {
  /** A blade that curves forward at its tip. */
  trigger: carvedForm("y", [
    [0, 0.4, 0.7, 3, 0.6], [0.25, 0.4, 0.9, 3, 0.25], [0.5, 0.42, 1, 3, 0.1], [0.75, 0.45, 1, 3, 0.2], [1, 0.5, 1, 3, 0.5],
  ]),
  /** A hammer with a neck below its spur. */
  hammer: turnedForm([[0, 0], [0.8, 0], [0.85, 0.35], [0.55, 0.62], [0.65, 0.78], [1, 0.9], [0.9, 1], [0, 1]]),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
