import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/**
 * The armpit's crease, where the arm's inner side meets the trunk's side. The armscye is the sagittal plane at its side distance: the trunk
 * owns the skin medial of that plane, the arm the rest.
 */
export const humanF1JointsArmpit: AutoMovieVector3Tuple =
  humanF1PlacementPoint("armpit");
