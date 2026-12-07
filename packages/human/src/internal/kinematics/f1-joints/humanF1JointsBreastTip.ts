import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the breast's path ends, along the same normal 8 mm past the top. */
export const humanF1JointsBreastTip: AutoMovieVector3Tuple =
  humanF1PlacementPoint("breastTip");
