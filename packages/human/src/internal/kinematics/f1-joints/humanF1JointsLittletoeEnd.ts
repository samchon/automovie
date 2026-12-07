import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the little toe's path ends: `beyond(littletoe2, littletoePad, 4)`, a point of its distal segment. */
export const humanF1JointsLittletoeEnd: AutoMovieVector3Tuple =
  humanF1PlacementPoint("littletoeEnd");
