import type { AutoMovieHumanF1NativeSites } from "../../../generation/AutoMovieHumanF1NativeSites";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "../../native-body/f1-placement/HUMAN_F1_PLACEMENT_REFERENCE";
import "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanF1Arm } from "../../arm/AutoMovieHumanF1Arm";
import { HUMAN_F1_BREAST } from "../../chest/HUMAN_F1_BREAST";
import { HUMAN_F1_FINGER_MIDDLE } from "../../digit/f1-fingers/HUMAN_F1_FINGER_MIDDLE";
import { HUMAN_F1_HAND } from "../../hand/f1-hand/HUMAN_F1_HAND";
import { HUMAN_F1_LEG } from "../../leg/f1-leg/HUMAN_F1_LEG";
import { HUMAN_F1_ROOT_CONTROLS } from "../../root-attachment/f1-root-controls/HUMAN_F1_ROOT_CONTROLS";
import { HUMAN_F1_TOE_BIG } from "../../digit/f1-toes/HUMAN_F1_TOE_BIG";
import { HUMAN_F1_TRUNK } from "../../native-body/HUMAN_F1_TRUNK";


/** f1 as stored, at the reference pose: the families of `AutoMovieHumanF1.BODY`, the placing table and the stored mammary loops. */
export const HUMAN_F1_NATIVE_SITES_F1: AutoMovieHumanF1NativeSites.IInput = {
  frames: HUMAN_F1_PLACEMENT_REFERENCE,
  point: (name: string): AutoMovieVector3Tuple =>
    humanF1PlacementPoint(name),
  body: {
    trunk: HUMAN_F1_TRUNK,
    arm: AutoMovieHumanF1Arm,
    hand: HUMAN_F1_HAND,
    leg: HUMAN_F1_LEG,
    breast: HUMAN_F1_BREAST,
  },
  roots: { breast: HUMAN_F1_ROOT_CONTROLS.breast },
  digits: {
    finger: HUMAN_F1_FINGER_MIDDLE,
    toe: HUMAN_F1_TOE_BIG,
  },
};
