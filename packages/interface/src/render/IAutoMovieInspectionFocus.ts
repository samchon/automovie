import type { IAutoMovieInspectionFocusFlagged } from "./IAutoMovieInspectionFocusFlagged";
import type { IAutoMovieInspectionFocusPattern } from "./IAutoMovieInspectionFocusPattern";

/**
 * What a fitted view frames: the drawn objects and marks a path pattern
 * selects, or every drawn flagged mark.
 *
 * The focus selects drawn geometry and marks for world-space bounds; it
 * contains no camera or interactive focus state. focusInspection refuses a
 * selection with no drawn bounds, including flagged focus when no drawn mark is
 * flagged.
 */
export type IAutoMovieInspectionFocus =
  | IAutoMovieInspectionFocusPattern
  | IAutoMovieInspectionFocusFlagged;
