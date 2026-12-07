import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoints } from "../../native-body/f1-placement/humanF1PlacementPoints";

/**
 * The auricle's long axis, from below the lobule to under the helix's top, through the middle of its cranial sheet. The ear frame's Y runs
 * from its first centre to its last (`AutoMovieHumanF1Frames`).
 */
export const humanF1JointsPlate: AutoMovieVector3Tuple[] =
  humanF1PlacementPoints("plate");
