import "../../../generation/anatomy/AutoMovieHumanArmPrior";
import { HUMAN_F1_SHOULDER_CAP_HUMERUS } from "../shoulder-cap-data/HUMAN_F1_SHOULDER_CAP_HUMERUS";

/**
 * The bind's abduction of the arm's axis from the vertical in the frontal
 * plane, radians: the arm prior's humerus direction (`AutoMovieHumanArmPrior.
 * PRIOR.arm.upper`), the same bone the arm's tube is built about, so the
 * shoulders' ellipse and the arm's tube stand on one axis.
 */
export const HUMAN_SHOULDER_CAP_ABDUCTION: number = Math.atan2(
  HUMAN_F1_SHOULDER_CAP_HUMERUS[2]!,
  -HUMAN_F1_SHOULDER_CAP_HUMERUS[1]!,
);
