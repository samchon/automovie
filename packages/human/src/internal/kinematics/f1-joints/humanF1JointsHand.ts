import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Reference joint `hand_r`. */
export const humanF1JointsHand: AutoMovieVector3Tuple =
  humanF1PlacementPoint("hand");
