import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** What a chess piece shows on its foot and on a carved head. */
export const CHESS_PIECE_DRESS: readonly IDetailForm.Row[] = [
  // A rim, a hollow and a ring under the stem.
  [/^base$/, turnedForm([
    [0.95, 0], [1, 0.07], [1, 0.32], [0.95, 0.44], [0.87, 0.48], [0.85, 0.56], [0.87, 0.64], [0.93, 0.68], [0.95, 0.76],
    [0.93, 0.84], [0.86, 0.9], [0.84, 1],
  ])],
  // A horse's head and a cross are carved round at both of their faces.
  [/^head$/, workedEdge("x", [
    [0, 0.04], [0.08, 0.022], [0.22, 0.006], [0.35, 0], [0.65, 0], [0.78, 0.006], [0.92, 0.022], [1, 0.04],
  ])],
  [/^cross$/, workedEdge("x", [[0, 0.03], [0.2, 0], [0.8, 0], [1, 0.03]])],
];
