import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** The corner the arm's path turns at, round the shoulder, from straight to the side to the line down to the elbow. */
export const humanF1JointsArmTurn: AutoMovieVector3Tuple =
  humanF1PlacementPoint("armTurn");
