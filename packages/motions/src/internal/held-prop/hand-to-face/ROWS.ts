import type { IAutoMovieMotionHumanHandToFaceRows } from "@automovie/interface";

import { ROWS as HAND_TO_FACE_ROWS_ROWS } from "../../face-gestures/hand-to-face-rows/ROWS";

/**
 * The tasks' rows.
 */
export const ROWS: Readonly<
  Record<
    IAutoMovieMotionHumanHandToFaceRows.Task,
    IAutoMovieMotionHumanHandToFaceRows.IRow
  >
> = HAND_TO_FACE_ROWS_ROWS;
