import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the thumb's path ends: `beyond(thumb3, thumbPad, 4)`, a point of its distal phalanx. */
export const humanF1JointsThumbEnd: AutoMovieVector3Tuple =
  humanF1PlacementPoint("thumbEnd");
