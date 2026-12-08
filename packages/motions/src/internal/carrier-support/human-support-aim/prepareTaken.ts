import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_CHEST } from "../../trunk-pose/HUMAN_TRUNK_POSE_CHEST";
import { twist as humanSupportAimTwist } from "./twist";

/**
 * How much of a yaw the trunk takes on top of its twist: as far as the
 * chest's and the spine's axial ranges hold, each taking its share.
 * Returns: A reader of the yaw taken for a posture's joints and the yaw asked.
 * When the range-of-motion table gives the chest or the spine
 * no twist.
 */
export function prepareTaken(): (
  joints: IAutoMovieMotionHumanPosture["joints"],
  yaw: number,
) => number {
  const share: number = HUMAN_TRUNK_POSE_CHEST;
  const chest: IAutoMovieAngleRange = humanSupportAimTwist(
    "chest",
    AutoMovieEngineDefaultHumanoidRom.chest?.twist,
  );
  const spine: IAutoMovieAngleRange = humanSupportAimTwist(
    "spine",
    AutoMovieEngineDefaultHumanoidRom.spine?.twist,
  );
  return (
    joints: IAutoMovieMotionHumanPosture["joints"],
    yaw: number,
  ): number => {
    const c: number = joints.chest?.[2] ?? 0;
    const s: number = joints.spine?.[2] ?? 0;
    const most: number = Math.max(
      0,
      Math.min((chest.max - c) / share, (spine.max - s) / (1 - share)),
    );
    const least: number = Math.min(
      0,
      Math.max((chest.min - c) / share, (spine.min - s) / (1 - share)),
    );
    return Math.min(most, Math.max(least, yaw));
  };
}
