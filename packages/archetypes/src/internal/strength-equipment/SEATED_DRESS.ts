import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";

/** The pads and holds that every machine with a seat has. */
export const SEATED_DRESS: readonly IDetailForm.Row[] = [
  [/^seat$/, APPARATUS_DRESSES.cushionY],
  [/^back-pad$/, APPARATUS_DRESSES.cushionZ],
  [/^hold-(left|right)$/, APPARATUS_DRESSES.grip],
  [/^hold-post-/, ROUND_DRESSES.bar],
];
