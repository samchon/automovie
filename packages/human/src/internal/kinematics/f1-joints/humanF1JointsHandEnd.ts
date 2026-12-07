import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/**
 * Where the arm's and the hand's paths end: 40 mm past the middle finger's first joint along the mean direction of the four fingers'
 * first segments (`toward(middle1, [[index1, index2], [middle1, middle2], [ring1, ring2], [pinky1, pinky2]], 40)` at the reference
 * pose), a point of the hand, about which the palm's sections past the knuckles are read.
 */
export const humanF1JointsHandEnd: AutoMovieVector3Tuple =
  humanF1PlacementPoint("handEnd");
