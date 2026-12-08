import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Reference joint `foot_r`. */
export const humanF1JointsFoot: AutoMovieVector3Tuple =
  humanF1PlacementPoint("foot");
