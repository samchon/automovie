import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/**
 * The cervical point, the corner between the floor under the jaw and the neck's front: the median cut's point farthest behind the chord
 * from pogonion to the neck's front 60 mm below it.
 */
export const humanF1LandmarksCervical: AutoMovieVector3Tuple =
  humanF1PlacementPoint("cervical");
