import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/** F1's trunk path: its start, its unit direction and its length. */
export const HUMAN_F1_TRUNK_LENGTH_FLOOR: AutoMovieVector3Tuple = humanF1PlacementPoint(
  "axisFloor",
);
