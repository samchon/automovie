import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { plateForm } from "../detail-forms/plateForm";

/** Forms of the wooden parts of a naval gun's carriage. */
export const NAVAL_CARRIAGE_FORMS = {
  /** A cheek whose rear goes down in steps on which the handspikes bear. */
  cheek: plateForm(
    "x",
    [
      [-1, -1],
      [-0.35, -1],
      [-0.35, -0.82],
      [0.1, -0.82],
      [0.1, -0.64],
      [0.55, -0.64],
      [0.55, -0.46],
      [1, -0.46],
      [1, 0.92],
      [0.9, 1],
      [-1, 1],
    ],
    [],
    { inset: 0.015, run: 0.06 },
  ),

  /** A beam of the carriage. */
  beam: easedForm(0.06),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
