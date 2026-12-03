import type { IAutoMovieCaptureSelectionSwept } from "./IAutoMovieCaptureSelectionSwept";
import type { IAutoMovieCaptureSelectionWhole } from "./IAutoMovieCaptureSelectionWhole";

/**
 * Which objects one cell draws: the request's own selection, or one unit of a
 * sweep alone or with its neighbours.
 *
 * `.agents/skills/visual-debugging/capture.md` asks for the whole, each unit
 * alone and each unit with the neighbours it touches. `parts` is the
 * selection's path patterns, which replace the inspection request's `parts` for
 * that cell.
 */
export type IAutoMovieCaptureSelection =
  | IAutoMovieCaptureSelectionWhole
  | IAutoMovieCaptureSelectionSwept;
