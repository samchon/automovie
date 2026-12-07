import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the pinky finger's path ends: `beyond(pinky3, pinkyPad, 4)`, a point of its distal phalanx. */
export const humanF1JointsPinkyEnd: AutoMovieVector3Tuple =
  humanF1PlacementPoint("pinkyEnd");
