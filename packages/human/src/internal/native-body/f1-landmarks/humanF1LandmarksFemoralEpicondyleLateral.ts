import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/**
 * The lateral femoral epicondyle (Wu et al. 2002, 4.4): on the skin's section through the knee centre (`calf_r`) square to the femur's
 * long axis (`thigh_r` to `calf_r`), the extreme along the hip centres' line (+Z) made square to the femur, on the lateral side. The
 * reference's knee stands extended, so its flexion axis is not read from a bend; the hip centres' line stands for it.
 */
export const humanF1LandmarksFemoralEpicondyleLateral: AutoMovieVector3Tuple =
  humanF1PlacementPoint("femoralEpicondyleLateral");
