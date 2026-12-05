import type { IAutoMovieHumanF1 } from "@automovie/interface";
import { humanRootMergeExtend } from "../../root-attachment/root-merge/humanRootMergeExtend";
import { AutoMovieHumanF1Arm } from "../../arm/AutoMovieHumanF1Arm";
import { AutoMovieHumanF1ArmRoot } from "../../arm/AutoMovieHumanF1ArmRoot";
import { HUMAN_F1_AURICLE } from "../../head/HUMAN_F1_AURICLE";
import { HUMAN_F1_BREAST } from "../../chest/HUMAN_F1_BREAST";
import { AutoMovieHumanF1Hand } from "../../hand/AutoMovieHumanF1Hand";
import { AutoMovieHumanF1Leg } from "../../leg/AutoMovieHumanF1Leg";
import { HUMAN_F1_NOSE } from "../../head/HUMAN_F1_NOSE";
import { HUMAN_F1_TRUNK } from "../HUMAN_F1_TRUNK";

/** The families the sewn body is built from. */
export const HUMAN_F1_BODY: IAutoMovieHumanF1.IBody = {
  trunk: HUMAN_F1_TRUNK,
  arm: humanRootMergeExtend(
    AutoMovieHumanF1Arm,
    AutoMovieHumanF1ArmRoot.root,
  ),
  hand: AutoMovieHumanF1Hand,
  leg: AutoMovieHumanF1Leg,
  ear: HUMAN_F1_AURICLE,
  nose: HUMAN_F1_NOSE,
  breast: HUMAN_F1_BREAST,
};
