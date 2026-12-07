import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/**
 * Where the leg's path ends: 40 mm past the ball of the foot along the mean direction of the five toes' first segments
 * (`toward(footBall, [[bigtoe1, bigtoe2], ..., [littletoe1, littletoe2]], 40)` at the reference pose), a point of the foot.
 */
export const humanF1JointsFootEnd: AutoMovieVector3Tuple =
  humanF1PlacementPoint("footEnd");
