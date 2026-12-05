import type { AutoMovieHumanF1NativeSites } from "../../../generation/AutoMovieHumanF1NativeSites";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "../../native-body/f1-placement/HUMAN_F1_PLACEMENT_REFERENCE";
import "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanF1Arm } from "../../arm/AutoMovieHumanF1Arm";
import { HUMAN_F1_BREAST } from "../../chest/HUMAN_F1_BREAST";
import { AutoMovieHumanF1FingerMiddle } from "../../digit/AutoMovieHumanF1FingerMiddle";
import { AutoMovieHumanF1Hand } from "../../hand/AutoMovieHumanF1Hand";
import { AutoMovieHumanF1Leg } from "../../leg/AutoMovieHumanF1Leg";
import { AutoMovieHumanF1RootControls } from "../../root-attachment/AutoMovieHumanF1RootControls";
import { AutoMovieHumanF1ToeBig } from "../../digit/AutoMovieHumanF1ToeBig";
import { HUMAN_F1_TRUNK } from "../../native-body/HUMAN_F1_TRUNK";


/** f1 as stored, at the reference pose: the families of `AutoMovieHumanF1.BODY`, the placing table and the stored mammary loops. */
export const HUMAN_F1_NATIVE_SITES_F1: AutoMovieHumanF1NativeSites.IInput = {
  frames: HUMAN_F1_PLACEMENT_REFERENCE,
  point: (name: string): AutoMovieVector3Tuple =>
    humanF1PlacementPoint(name),
  body: {
    trunk: HUMAN_F1_TRUNK,
    arm: AutoMovieHumanF1Arm,
    hand: AutoMovieHumanF1Hand,
    leg: AutoMovieHumanF1Leg,
    breast: HUMAN_F1_BREAST,
  },
  roots: { breast: AutoMovieHumanF1RootControls.breast },
  digits: {
    finger: AutoMovieHumanF1FingerMiddle,
    toe: AutoMovieHumanF1ToeBig,
  },
};
