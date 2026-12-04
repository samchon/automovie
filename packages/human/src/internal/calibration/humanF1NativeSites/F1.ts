import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanF1Arm } from "../../arm/AutoMovieHumanF1Arm";
import { AutoMovieHumanF1Breast } from "../../chest/AutoMovieHumanF1Breast";
import { AutoMovieHumanF1FingerMiddle } from "../../digit/AutoMovieHumanF1FingerMiddle";
import { AutoMovieHumanF1Hand } from "../../hand/AutoMovieHumanF1Hand";
import { AutoMovieHumanF1Leg } from "../../leg/AutoMovieHumanF1Leg";
import { AutoMovieHumanF1RootControls } from "../../root-attachment/AutoMovieHumanF1RootControls";
import { AutoMovieHumanF1ToeBig } from "../../digit/AutoMovieHumanF1ToeBig";
import { AutoMovieHumanF1Trunk } from "../../native-body/AutoMovieHumanF1Trunk";

import type { IInput } from "./IInput";

export const F1: IInput = {
  frames: AutoMovieHumanF1Placement.REFERENCE,
  point: (name: string): AutoMovieVector3Tuple =>
    AutoMovieHumanF1Placement.point(name),
  body: {
    trunk: AutoMovieHumanF1Trunk,
    arm: AutoMovieHumanF1Arm,
    hand: AutoMovieHumanF1Hand,
    leg: AutoMovieHumanF1Leg,
    breast: AutoMovieHumanF1Breast,
  },
  roots: { breast: AutoMovieHumanF1RootControls.breast },
  digits: {
    finger: AutoMovieHumanF1FingerMiddle,
    toe: AutoMovieHumanF1ToeBig,
  },
};
