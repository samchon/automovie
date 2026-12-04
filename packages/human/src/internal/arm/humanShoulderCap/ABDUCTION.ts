import "../../../generation/AutoMovieHumanArmPrior";
import { HUMAN_F1_SHOULDER_CAP_HUMERUS } from "../AutoMovieHumanShoulderCapData";

export const ABDUCTION: number = Math.atan2(
  HUMAN_F1_SHOULDER_CAP_HUMERUS[2]!,
  -HUMAN_F1_SHOULDER_CAP_HUMERUS[1]!,
);
