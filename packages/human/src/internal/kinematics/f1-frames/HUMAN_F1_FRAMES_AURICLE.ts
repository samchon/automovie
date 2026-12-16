import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_F1_SEGMENT_FRAME_PARAMS } from "../../native-body/f1/HUMAN_F1_SEGMENT_FRAME_PARAMS";

/** Keep the mutable inspection tuple separate from the construction preset. */
export const HUMAN_F1_FRAMES_AURICLE: AutoMovieVector3Tuple = [
  ...HUMAN_F1_SEGMENT_FRAME_PARAMS.auriclePlaneNormal,
];
