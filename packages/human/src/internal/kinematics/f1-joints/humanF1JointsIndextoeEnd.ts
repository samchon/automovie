import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the index toe's path ends: `beyond(indextoe2, indextoePad, 4)`, a point of its distal segment. */
export const humanF1JointsIndextoeEnd: AutoMovieVector3Tuple =
  humanF1PlacementPoint("indextoeEnd");
