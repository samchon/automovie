import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** The far point of the little toe's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its path aims at it. */
export const humanF1JointsLittletoePad: AutoMovieVector3Tuple =
  humanF1PlacementPoint("littletoePad");
