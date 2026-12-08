import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the ring toe's path ends: `beyond(ringtoe2, ringtoePad, 4)`, a point of its distal segment. */
export const humanF1JointsRingtoeEnd: AutoMovieVector3Tuple =
  humanF1PlacementPoint("ringtoeEnd");
