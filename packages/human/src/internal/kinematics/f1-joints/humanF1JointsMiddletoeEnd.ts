import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the middle toe's path ends: `beyond(middletoe2, middletoePad, 4)`, a point of its distal segment. */
export const humanF1JointsMiddletoeEnd: AutoMovieVector3Tuple =
  humanF1PlacementPoint("middletoeEnd");
