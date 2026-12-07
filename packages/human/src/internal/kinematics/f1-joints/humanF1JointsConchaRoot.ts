import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** The middle of the concha's floor, 6 mm under its skin: the level tragion is read at. */
export const humanF1JointsConchaRoot: AutoMovieVector3Tuple =
  humanF1PlacementPoint("conchaRoot");
