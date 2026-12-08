import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/**
 * RS, the radial styloid (Wu et al. 2005, 2.3.6): on the skin's section through the wrist centre (`hand_r`) square to the forearm's
 * long axis (`lowerarm_r` to `hand_r`), the end of the section's diameter nearer the thumb's carpometacarpal joint (`thumb_01_r`).
 * The bistyloid breadth is the wrist's greatest breadth, so the diameter runs between the styloids.
 */
export const humanF1LandmarksStyloidRadial: AutoMovieVector3Tuple =
  humanF1PlacementPoint("styloidRadial");
