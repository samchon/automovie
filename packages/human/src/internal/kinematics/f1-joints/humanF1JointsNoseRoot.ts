import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the nose's path starts, inside the face 5 mm behind the frontal plane through the alar grooves. */
export const humanF1JointsNoseRoot: AutoMovieVector3Tuple =
  humanF1PlacementPoint("noseRoot");
