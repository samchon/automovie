import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES as JOINERY } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES as ROUND } from "../detail-forms/ROUND_DRESSES";
import { roundedBox } from "../detail-forms/roundedBox";

/**
 * What each part of a high chair shows in high detail: a moulded shell with full edges, a
 * tray with a rim, and tube legs on rubber feet.
 */
export const HIGH_CHAIR_DRESS: readonly IDetailForm.Row[] = [
  [/^leg-\d$/, ROUND.legFromFoot],
  [/^seat$/, roundedBox(0.3)],
  [/^back$/, roundedBox(0.45, { along: "z", corner: 2 })],
  [/^side-(left|right)$/, roundedBox(0.45, { along: "x", corner: 1.5 })],
  [/^tray$/, JOINERY.tray],
];
