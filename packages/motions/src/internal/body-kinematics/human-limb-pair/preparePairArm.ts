import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import {
  prepareHumanArmObstacles,
  preparePosedHumanArmClearance,
} from "../../arm-clearance/HumanArmClearance";
import { prepareHumanArmOvershoot } from "../../arm-trajectory/kinematics/prepareHumanArmOvershoot";
import { prepareApplyHumanLimbFit } from "../../limb-chain-placement/prepareApplyHumanLimbFit";
import { prepareHumanLimbGoalWorld } from "../../limb-chain-placement/prepareHumanLimbGoalWorld";
import { prepareReadHumanLimbSeed } from "../prepareReadHumanLimbSeed";
import type { IPairArm } from "./IPairArm";
import type { IPairBones } from "./IPairBones";
import { LEFT } from "./LEFT";
import { RIGHT } from "./RIGHT";
import { triple } from "./triple";

/** Prepare one arm of a coupled pair: its fit, seed, clearance and goal readers. */
export function preparePairArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IPairArm {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const mine: IPairBones = side === "left" ? LEFT : RIGHT;
  const theirs: IPairBones = side === "left" ? RIGHT : LEFT;
  const elbow: number = AutoMovieEngineBoneIndex[mine.lower];
  const wrist: number = AutoMovieEngineBoneIndex[mine.hand];
  const obstacles: ReturnType<typeof prepareHumanArmObstacles> =
    prepareHumanArmObstacles(body, [other]);
  const overshoot: ReturnType<typeof prepareHumanArmOvershoot> =
    prepareHumanArmOvershoot(body, side);
  return {
    side,
    other,
    chain: (bone: AutoMovieHumanoidBone): boolean =>
      bone === mine.upper || bone === mine.lower || bone === mine.hand,
    world: prepareHumanLimbGoalWorld(body, limb),
    apply: prepareApplyHumanLimbFit(body, limb),
    seed: prepareReadHumanLimbSeed(body, limb),
    posed: preparePosedHumanArmClearance(side),
    read: (pose: IAutoMoviePose): IAutoMovieMotionHumanArmClearance.IArm => {
      const placed: (IAutoMovieJointPose | undefined)[] = [];
      for (const joint of pose.joints) {
        const at: number = AutoMovieEngineBoneIndex[joint.bone];
        if (placed[at] === undefined) placed[at] = joint;
      }
      return {
        upper: triple(placed[AutoMovieEngineBoneIndex[mine.upper]]),
        lower: triple(placed[elbow]),
        hand: triple(placed[wrist]),
      };
    },
    meets: (bones: IAutoMovieResolvedBones): boolean =>
      overshoot(
        obstacles(bones).filter(
          ({ bone }: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
            bone === theirs.upper ||
            bone === theirs.lower ||
            bone === theirs.hand,
        ),
      )(bones[elbow]!.worldPosition, bones[wrist]!.worldPosition) > 0,
  };
}
