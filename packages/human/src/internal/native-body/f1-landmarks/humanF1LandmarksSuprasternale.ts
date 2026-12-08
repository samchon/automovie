import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/**
 * IJ, suprasternale, the deepest point of the jugular notch (Wu et al. 2005, 2.3.1): on the median section (z = 0), the front profile's
 * most posterior point between 1,330 and 1,430 mm high, the pit where the neck's front meets the manubrium, 3.2 mm deeper than the
 * profile at the nearer window end. Its height is 0.833 of stature (the skin's highest point, 1,699.7 mm), against ANSUR II women's
 * 0.8164 +- 0.0071 (+2.3 SD).
 */
export const humanF1LandmarksSuprasternale: AutoMovieVector3Tuple =
  humanF1PlacementPoint("suprasternale");
