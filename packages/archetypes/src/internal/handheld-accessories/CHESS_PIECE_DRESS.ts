import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** What a turned chess piece shows on its foot: a rim, a hollow and a ring under the stem. */
export const CHESS_PIECE_DRESS: readonly IDetailForm.Row[] = [
  [/^base$/, turnedForm([
    [0.95, 0], [1, 0.07], [1, 0.32], [0.95, 0.44], [0.87, 0.48], [0.85, 0.56], [0.87, 0.64], [0.93, 0.68], [0.95, 0.76],
    [0.93, 0.84], [0.86, 0.9], [0.84, 1],
  ])],
];
