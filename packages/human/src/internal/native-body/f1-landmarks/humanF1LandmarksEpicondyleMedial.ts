import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/** EM, the medial humeral epicondyle: the same section's extreme on the medial side (skin breadth EL to EM 75.0 mm; bony 61.9 +- 4.2 mm). */
export const humanF1LandmarksEpicondyleMedial: AutoMovieVector3Tuple =
  humanF1PlacementPoint("epicondyleMedial");
