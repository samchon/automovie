import "../../../generation/AutoMovieHumanArmPrior";
import { HUMAN_F1_SHOULDER_CAP_HUMERUS } from "../AutoMovieHumanShoulderCapData";

export const STRETCH: number =
  Math.hypot(HUMAN_F1_SHOULDER_CAP_HUMERUS[0]!, HUMAN_F1_SHOULDER_CAP_HUMERUS[1]!, HUMAN_F1_SHOULDER_CAP_HUMERUS[2]!) / -HUMAN_F1_SHOULDER_CAP_HUMERUS[1]!;
