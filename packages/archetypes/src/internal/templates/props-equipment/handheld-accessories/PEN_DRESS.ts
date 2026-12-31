import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { grooves } from "../detail-forms/grooves";
import { turnedForm } from "../detail-forms/turnedForm";

/** What a pen's barrel shows from its rear end: the clip on its bridge, a waist and the ringed grip. */
export const PEN_DRESS: readonly IDetailForm.Row[] = [
  [
    /^barrel$/,
    turnedForm([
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
  ],
  [/^bridge$/, easedForm(0.2)],
  [/^clip$/, easedForm(0.3)],
];
