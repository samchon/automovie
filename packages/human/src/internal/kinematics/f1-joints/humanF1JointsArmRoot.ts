import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/**
 * Where the arm's path starts, inside the trunk beside the armscye's plane, 35 mm above the armpit's crease and midway between the
 * shoulder's fore and aft edges. The path leaves it straight to the side, so the arm's first sections lie beside that plane.
 */
export const humanF1JointsArmRoot: AutoMovieVector3Tuple =
  humanF1PlacementPoint("armRoot");
