import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/** US, the ulnar styloid: the other end of that diameter (skin bistyloid breadth 55.7 mm; bony 49.4 +- 3.3 mm). */
export const humanF1LandmarksStyloidUlnar: AutoMovieVector3Tuple =
  humanF1PlacementPoint("styloidUlnar");
