import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/** Nasion, the root of the nose: the front profile's most posterior point from 15 to 50 mm above pronasale. */
export const humanF1LandmarksNasion: AutoMovieVector3Tuple =
  humanF1PlacementPoint("nasion");
