import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/** Endocanthion, the inner corner of the eye (Katina: where the two lid curves cross): the skin's rims within 6 mm of the globe, least z. */
export const humanF1LandmarksEndocanthion: AutoMovieVector3Tuple =
  humanF1PlacementPoint("endocanthion");
