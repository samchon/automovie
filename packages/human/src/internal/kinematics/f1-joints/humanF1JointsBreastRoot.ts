import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/**
 * Where the breast's path starts, inside the chest 30 mm behind the dome's top along the skin's normal there: the top is the skin's
 * point farthest along that normal, and the normal the vector area of the skin within 12 mm of the top.
 */
export const humanF1JointsBreastRoot: AutoMovieVector3Tuple =
  humanF1PlacementPoint("breastRoot");
