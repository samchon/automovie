import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A straight handle with a groove over its plug and one under its collar, and a switch on its side. */
export const MICROPHONE_HANDLE: IDetailForm.Dress = piecedForm(
  {
    dress: turnedForm([
      [0.9, 0],
      [1, 0, 0.1],
      [1, 0.05],
      [0.95, 0.055],
      [0.95, 0.065],
      [1, 0.07],
      [1, 0.94],
      [0.94, 0.945],
      [0.94, 0.96],
      [1, 0.965],
      [1, 1],
    ]),
    size: [1, 1, 1],
  },
  { dress: easedForm(0.2), size: [0.16, 0.13, 0.3], at: [0.42, 0.1, 0] },
  { dress: easedForm(0.25), size: [0.16, 0.05, 0.18], at: [0.46, 0.12, 0] },
);
