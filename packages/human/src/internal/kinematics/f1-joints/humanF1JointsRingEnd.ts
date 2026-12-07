import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the ring finger's path ends: `beyond(ring3, ringPad, 4)`, a point of its distal phalanx. */
export const humanF1JointsRingEnd: AutoMovieVector3Tuple =
  humanF1PlacementPoint("ringEnd");
