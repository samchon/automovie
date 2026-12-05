import type { IAutoMovieHumanF1 } from "@automovie/interface";
import { humanRootMergeExtend } from "../../root-attachment/root-merge/humanRootMergeExtend";
import { AutoMovieHumanF1Arm } from "../../arm/AutoMovieHumanF1Arm";
import { HUMAN_F1_ARM_ROOT } from "../../arm/f1-arm-root/HUMAN_F1_ARM_ROOT";
import { HUMAN_F1_AURICLE } from "../../head/HUMAN_F1_AURICLE";
import { HUMAN_F1_BREAST } from "../../chest/HUMAN_F1_BREAST";
import { HUMAN_F1_HAND } from "../../hand/f1-hand/HUMAN_F1_HAND";
import { HUMAN_F1_LEG } from "../../leg/f1-leg/HUMAN_F1_LEG";
import { HUMAN_F1_NOSE } from "../../head/HUMAN_F1_NOSE";
import { HUMAN_F1_TRUNK } from "../HUMAN_F1_TRUNK";

/** The families the sewn body is built from. */
export const HUMAN_F1_BODY: IAutoMovieHumanF1.IBody = {
  trunk: HUMAN_F1_TRUNK,
  arm: humanRootMergeExtend(
    AutoMovieHumanF1Arm,
    HUMAN_F1_ARM_ROOT.root,
  ),
  hand: HUMAN_F1_HAND,
  leg: HUMAN_F1_LEG,
  ear: HUMAN_F1_AURICLE,
  nose: HUMAN_F1_NOSE,
  breast: HUMAN_F1_BREAST,
};
