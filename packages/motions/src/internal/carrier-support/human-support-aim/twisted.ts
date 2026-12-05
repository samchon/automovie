import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { HUMAN_TRUNK_POSE_CHEST } from "../../trunk-pose/HUMAN_TRUNK_POSE_CHEST";

import type { TwistedAddBone } from "./TwistedAddBone";

/**
 * The trunk's joints twisted by a yaw, shared as the trunk's turn shares it.
 */
export function twisted(
  joints: IAutoMovieMotionHumanPosture["joints"],
  yaw: number,
): IAutoMovieMotionHumanPosture["joints"] {
  if (yaw === 0) return joints;
  function add(
    bone: TwistedAddBone,
    share: number,
  ): [number, number, number] {
    const at: readonly [number, number, number] = joints[bone] ?? [0, 0, 0];
    return [at[0], at[1], at[2] + share * yaw];
  }
  return {
    ...joints,
    chest: add("chest", HUMAN_TRUNK_POSE_CHEST),
    spine: add("spine", 1 - HUMAN_TRUNK_POSE_CHEST),
  };
}
