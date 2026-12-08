import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanShoulderJointOf } from "../../arm/shoulder-joint/humanShoulderJointOf";

/**
 * Population GH generic transferred through the authored shoulder frame.
 * The acromion AP prior and internal neck overlap are not measured AcrLR
 * and Acr2; ShoulderJoint names that origin/frame-transfer approximation.
 *
 * @param shoulder The shoulder point `[x, y, z]`, mm.
 * @param neck Internal overlap's left lateral support, calibration mm.
 * @param scale Calibration millimetres per publication millimetre.
 * @returns The glenohumeral centre `[x, y, z]`, mm.
 */
export function humanTrunkLandmarksGlenohumeral(
  shoulder: Readonly< AutoMovieVector3Tuple>,
  neck: Readonly< AutoMovieVector3Tuple>,
  scale: number,
): AutoMovieVector3Tuple {
  return humanShoulderJointOf(shoulder, neck, scale).centre;
}
