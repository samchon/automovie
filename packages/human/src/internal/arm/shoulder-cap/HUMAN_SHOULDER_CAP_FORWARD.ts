import "../../../generation/anatomy/AutoMovieHumanArmPrior";
import { HUMAN_F1_SHOULDER_CAP_HUMERUS } from "../shoulder-cap-data/HUMAN_F1_SHOULDER_CAP_HUMERUS";

/** Forward drift of the arm's axis per millimetre of descent: the humerus direction's forward over its downward component. */
export const HUMAN_SHOULDER_CAP_FORWARD: number = HUMAN_F1_SHOULDER_CAP_HUMERUS[0]! / -HUMAN_F1_SHOULDER_CAP_HUMERUS[1]!;
