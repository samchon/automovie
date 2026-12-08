import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/** Pronasale, the nose's tip: on the head's median section, the front profile's most anterior point between 1,535 and 1,575 mm high. */
export const humanF1LandmarksPronasale: AutoMovieVector3Tuple =
  humanF1PlacementPoint("pronasale");
