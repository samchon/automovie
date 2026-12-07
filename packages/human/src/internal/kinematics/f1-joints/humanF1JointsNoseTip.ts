import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the nose's path ends, straight forward past its tip. */
export const humanF1JointsNoseTip: AutoMovieVector3Tuple =
  humanF1PlacementPoint("noseTip");
