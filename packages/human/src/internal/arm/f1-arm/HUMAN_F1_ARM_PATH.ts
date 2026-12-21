import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsArmRoot } from "../../kinematics/f1-joints/humanF1JointsArmRoot";
import { humanF1JointsArmTurn } from "../../kinematics/f1-joints/humanF1JointsArmTurn";
import { humanF1JointsHand } from "../../kinematics/f1-joints/humanF1JointsHand";
import { humanF1JointsHandEnd } from "../../kinematics/f1-joints/humanF1JointsHandEnd";
import { humanF1JointsLowerarm } from "../../kinematics/f1-joints/humanF1JointsLowerarm";
import { humanF1JointsMiddle1 } from "../../kinematics/f1-joints/humanF1JointsMiddle1";

/** Joint path carrying both the measured planes and the arm skin. */
export const HUMAN_F1_ARM_PATH: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves"> = {
  centres: [
    humanF1JointsArmRoot, humanF1JointsArmTurn, humanF1JointsLowerarm,
    humanF1JointsHand, humanF1JointsMiddle1, humanF1JointsHandEnd,
  ],
  halves: [65, 30, 10, 16],
};
