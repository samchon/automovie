import type { IDetailForm } from "../detail-forms/IDetailForm";
import { edgedForm } from "../detail-forms/edgedForm";

/** A pressed board with round corners and broken edges. */
export const CLIPBOARD_DRESS: readonly IDetailForm.Row[] = [
  [
    /^board$/,
    edgedForm("y", "y", 4, [
      [0, 0.25],
      [0.25, 0],
      [0.75, 0],
      [1, 0.25],
    ]),
  ],
];
