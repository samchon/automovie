import type { IDetailForm } from "../detail-forms/IDetailForm";
import { edgedForm } from "../detail-forms/edgedForm";

/** A card die-cut with round corners, by the share of a poker card's 3.5 mm in its 63.5 mm. */
export const PLAYING_CARD_DRESS: readonly IDetailForm.Row[] = [
  [
    /^card$/,
    edgedForm("y", "x", 0.055, [
      [0, 0],
      [1, 0],
    ]),
  ],
];
