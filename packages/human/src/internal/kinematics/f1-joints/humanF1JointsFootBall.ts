import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** Where the leg's path ends past the ankle, in the ball of the foot. */
export const humanF1JointsFootBall: AutoMovieVector3Tuple =
  humanF1PlacementPoint("footBall");
