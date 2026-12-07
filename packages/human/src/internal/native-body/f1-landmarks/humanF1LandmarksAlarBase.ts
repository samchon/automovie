import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/**
 * The alar base (Katina 2015, alare crest: the facial insertion of each alar base), over the level cuts from subnasale's height to
 * pronasale's: the floor of the sharpest valley beside the nose on +Z that turns 60 degrees or more, the most lateral of them.
 */
export const humanF1LandmarksAlarBase: AutoMovieVector3Tuple =
  humanF1PlacementPoint("alarBase");
