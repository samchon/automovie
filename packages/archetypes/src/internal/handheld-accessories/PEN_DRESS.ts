import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { grooves } from "../detail-forms/grooves";
import { piecedForm } from "../detail-forms/piecedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** What a pen's barrel shows from its rear end: the clip on its bridge, a waist and the ringed grip. */
export const PEN_DRESS: readonly IDetailForm.Row[] = [
  [
    /^barrel$/,
    piecedForm(
      {
        dress: turnedForm([
          [0.88, 0],
          [1, 0, 0.24],
          [1, 0.6],
          [0.95, 0.61],
          [0.95, 0.63],
          [1, 0.64],
          ...grooves(0.68, 0.93, 9, 0.88, 0.96),
          [0.98, 0.96],
          [1, 1],
        ]),
        size: [1, 1, 1],
      },
      { dress: easedForm(0.2), size: [0.34, 0.025, 0.4], at: [0.62, -0.455, 0] },
      { dress: easedForm(0.3), size: [0.12, 0.3, 0.4], at: [0.73, -0.3175, 0] },
    ),
  ],
];
