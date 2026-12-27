import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";

/** A jaw whose free end is rounded, seen from above. */
const JAW: IDetailForm.Dress = plateForm("y", [
  [-1, -1],
  [0.6, -1],
  [0.86, -0.86],
  [1, -0.55],
  [1, 0.55],
  [0.86, 0.86],
  [0.6, 1],
  [-1, 1],
]);

/** The clamp of a boom arm with its screw. */
export const BOOM_MIC_DRAWINGS = [
  { part: "topJaw", form: JAW },
  {
    part: "bottomJaw",
    // The lower jaw over the knob of the screw that clamps the desk.
    form: piecedForm(
      { dress: JAW, size: [1, 0.55, 1], at: [0, 0.225, 0] },
      { dress: ROUND_DRESSES.knurled, size: [0.6, 0.45, [0, 0.6]], at: [0, -0.275, 0.1] },
    ),
  },
  { part: "spine", form: easedForm(0.15) },
] as const;
