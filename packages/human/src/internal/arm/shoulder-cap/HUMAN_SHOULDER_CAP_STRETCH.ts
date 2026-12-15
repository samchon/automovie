import "../../../generation/anatomy/AutoMovieHumanArmPrior";
import { HUMAN_F1_SHOULDER_CAP_HUMERUS } from "../shoulder-cap-data/HUMAN_F1_SHOULDER_CAP_HUMERUS";

/**
 * Stretch of the arm's horizontal cut over its girth radius: a cylinder whose
 * axis leans from the vertical by the humerus' whole tilt is cut by a level
 * plane into an ellipse longer by one over the cosine of that tilt, along
 * the lean, which lies almost in the frontal plane.
 */
export const HUMAN_SHOULDER_CAP_STRETCH: number =
  Math.hypot(HUMAN_F1_SHOULDER_CAP_HUMERUS[0]!, HUMAN_F1_SHOULDER_CAP_HUMERUS[1]!, HUMAN_F1_SHOULDER_CAP_HUMERUS[2]!) / -HUMAN_F1_SHOULDER_CAP_HUMERUS[1]!;
