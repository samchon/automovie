import type { IDetailForm } from "../detail-forms/IDetailForm";
import { plateForm } from "../detail-forms/plateForm";

/** A notched leaf over the breech and a narrow post over the muzzle, seen along the gun. Design choices. */
export const GUN_SIGHT_DRESS: readonly IDetailForm.Row[] = [
  [
    /^rear-sight$/,
    plateForm("z", [
      [-1, -1], [1, -1], [1, 1], [0.25, 1], [0.25, 0.7], [-0.25, 0.7], [-0.25, 1], [-1, 1],
    ]),
  ],
  [/^front-sight$/, plateForm("z", [[-1, -1], [1, -1], [0.6, 1], [-0.6, 1]])],
];
