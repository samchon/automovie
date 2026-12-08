import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/** The eyeball's centre on +Z: the middle of the eyeball piece, a piece whose box is a cube of 18 to 36 mm within 15 percent. */
export const humanF1LandmarksGlobe: AutoMovieVector3Tuple =
  humanF1PlacementPoint("globe");
