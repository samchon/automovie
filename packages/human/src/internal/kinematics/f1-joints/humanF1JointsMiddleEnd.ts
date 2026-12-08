import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the middle finger's path ends: `beyond(middle3, middlePad, 4)`, a point of its distal phalanx. */
export const humanF1JointsMiddleEnd: AutoMovieVector3Tuple =
  humanF1PlacementPoint("middleEnd");
