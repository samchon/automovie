import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmClearance,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePosedHumanArmClearance } from "../../arm-clearance/HumanArmClearance";
import { prepareApplyHumanLimbFit } from "../../limb-chain-placement/prepareApplyHumanLimbFit";
import { prepareHumanLimbGoalWorld } from "../../limb-chain-placement/prepareHumanLimbGoalWorld";
import { prepareReadHumanLimbSeed } from "../prepareReadHumanLimbSeed";

/**
 * One arm of the pair, with what the body fixes of it.
 */
export interface IPairArm {
  side: AutoMovieHumanSide;
  other: AutoMovieHumanSide;

  /**
   * Whether a bone is one of its own chain.
   */
  chain: (bone: AutoMovieHumanoidBone) => boolean;
  world: ReturnType<typeof prepareHumanLimbGoalWorld>;
  apply: ReturnType<typeof prepareApplyHumanLimbFit>;
  seed: ReturnType<typeof prepareReadHumanLimbSeed>;
  posed: ReturnType<typeof preparePosedHumanArmClearance>;
  read: (pose: IAutoMoviePose) => IAutoMovieMotionHumanArmClearance.IArm;

  /**
   * Whether its forearm meets the other arm's segments.
   */
  meets: (bones: IAutoMovieResolvedBones) => boolean;
}
