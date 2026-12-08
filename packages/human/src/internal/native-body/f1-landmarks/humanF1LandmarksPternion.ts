import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/**
 * Pternion, the heel's back: the skin vertex farthest behind the ankle centre along the foot's level long axis (the ankle centre to the
 * second toe's metatarsophalangeal joint, `indextoe_01_r`), below the ankle centre, within 30 mm of the foot's sagittal plane through the
 * ankle centre and 150 mm of it; 46.6 mm behind the ankle centre.
 */
export const humanF1LandmarksPternion: AutoMovieVector3Tuple =
  humanF1PlacementPoint("pternion");
