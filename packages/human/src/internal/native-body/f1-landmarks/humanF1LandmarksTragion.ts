import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/**
 * Tragion, read at the tragus's crest: on the head's level section through the concha's deepest point (1,563 mm,
 * `AutoMovieHumanF1Joints.conchaRoot`), the outline point farthest out (+Z) from 0 to 20 mm in front of that point. Farkas's tragion is
 * the notch at the tragus's upper margin, a few millimetres above this crest; the head frame reads it only for its origin, the
 * bitragion midpoint.
 */
export const humanF1LandmarksTragion: AutoMovieVector3Tuple =
  humanF1PlacementPoint("tragion");
