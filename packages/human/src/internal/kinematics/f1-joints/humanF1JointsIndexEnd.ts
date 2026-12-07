import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the index finger's path ends: 4 mm past its pad's far point on the line from its last joint (`beyond(index3, indexPad, 4)`), a point of its distal phalanx. */
export const humanF1JointsIndexEnd: AutoMovieVector3Tuple =
  humanF1PlacementPoint("indexEnd");
