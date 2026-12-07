import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/**
 * EL, the lateral humeral epicondyle (Wu et al. 2005, 2.3.4): on the skin's section through the elbow centre (`lowerarm_r`) square to
 * the humerus's long axis (`upperarm_r` to `lowerarm_r`), the extreme along the elbow's flexion axis, the normal of the plane the
 * humerus and the forearm span (the reference's elbow stands flexed 37 degrees, so that plane is defined), on the lateral side.
 */
export const humanF1LandmarksEpicondyleLateral: AutoMovieVector3Tuple =
  humanF1PlacementPoint("epicondyleLateral");
