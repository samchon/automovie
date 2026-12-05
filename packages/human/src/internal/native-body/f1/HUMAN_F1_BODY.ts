import type { IAutoMovieHumanF1 } from "@automovie/interface";
import { humanRootMergeExtend } from "../../root-attachment/root-merge/humanRootMergeExtend";
import { AutoMovieHumanF1Arm } from "../../arm/AutoMovieHumanF1Arm";
import { AutoMovieHumanF1ArmRoot } from "../../arm/AutoMovieHumanF1ArmRoot";
import { AutoMovieHumanF1Auricle } from "../../head/AutoMovieHumanF1Auricle";
import { AutoMovieHumanF1Breast } from "../../chest/AutoMovieHumanF1Breast";
import { AutoMovieHumanF1Hand } from "../../hand/AutoMovieHumanF1Hand";
import { AutoMovieHumanF1Leg } from "../../leg/AutoMovieHumanF1Leg";
import { AutoMovieHumanF1Nose } from "../../head/AutoMovieHumanF1Nose";
import { AutoMovieHumanF1Trunk } from "../AutoMovieHumanF1Trunk";

/** The families the sewn body is built from. */
export const HUMAN_F1_BODY: IAutoMovieHumanF1.IBody = {
  trunk: AutoMovieHumanF1Trunk,
  arm: humanRootMergeExtend(
    AutoMovieHumanF1Arm,
    AutoMovieHumanF1ArmRoot.root,
  ),
  hand: AutoMovieHumanF1Hand,
  leg: AutoMovieHumanF1Leg,
  ear: AutoMovieHumanF1Auricle,
  nose: AutoMovieHumanF1Nose,
  breast: AutoMovieHumanF1Breast,
};
