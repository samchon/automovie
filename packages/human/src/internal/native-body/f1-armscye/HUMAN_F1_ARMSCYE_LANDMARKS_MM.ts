import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_F1_ARMSCYE_PARAMS } from "../../../generation/f1/HUMAN_F1_ARMSCYE_PARAMS";

/** Armscye dividing landmarks in thorax frame sourced from `HUMAN_F1_ARMSCYE_PARAMS`. */
export const HUMAN_F1_ARMSCYE_LANDMARKS_MM: readonly AutoMovieVector3Tuple[] =
  HUMAN_F1_ARMSCYE_PARAMS.landmarksThoraxMm;
