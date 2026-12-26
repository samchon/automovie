import type { IDetailForm } from "../detail-forms/IDetailForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { roundedBox } from "../detail-forms/roundedBox";

/** The ribbed slider of a dryer. */
export const HAIR_CARE_DRESS: readonly IDetailForm.Row[] = [
  [/^powerSwitch$/, piecedForm(
    { dress: roundedBox(0.3), size: [1, 1, 0.55], at: [0, 0, -0.225] },
    ...[-0.28, 0, 0.28].map((y): IDetailForm.IPiece => (
      { dress: roundedBox(0.4), size: [0.84, 0.13, 0.6], at: [0, y, 0.2] }
    )),
  )],
];
