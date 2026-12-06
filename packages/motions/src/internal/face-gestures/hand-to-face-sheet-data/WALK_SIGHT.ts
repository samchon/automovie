import type { IAutoMovieVector3 } from "@automovie/interface";

import { GAZE as HAND_TO_FACE_SHEET_DATA_GAZE } from "./GAZE";

export const WALK_SIGHT: IAutoMovieVector3 = {
  x: 0,
  y: -Math.sin(HAND_TO_FACE_SHEET_DATA_GAZE),
  z: Math.cos(HAND_TO_FACE_SHEET_DATA_GAZE),
};
