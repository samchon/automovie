import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/**
 * The face's landmarks below were read on the reference's outer skin by rule, on +Z and the median plane only
 * (`test/src/reference-conics/FamilyConicFace.ts --landmarks --outer`, 2026-11-29), as the face's design asks
 * (`docs/techniques/face-one-shot.md`, Wiring). They place the eye's and the mouth's frames and the face's dividing surfaces.
 */
export const humanF1LandmarksStomion: AutoMovieVector3Tuple =
  humanF1PlacementPoint("stomion");
