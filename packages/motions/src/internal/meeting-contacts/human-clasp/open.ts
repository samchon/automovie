import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";

/**
 * The offered hand: flat, the thumb's three joints extended to the end of
 * the body's range.
 *
 * @param body The body.
 * @param side The hand.
 * @returns Clinical degrees of every digit bone of that hand.
 */
export function open(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPosture["joints"] {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...HumanHandShape(side, "flat"),
  };
  for (const part of ["Metacarpal", "Proximal", "Distal"] as const) {
    const bone: AutoMovieHumanoidBone =
      `${side}Thumb${part}` as AutoMovieHumanoidBone;
    joints[bone] = [
      AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
        bone,
        body.skeleton,
      )({ bone, flexion: -180, abduction: 0, twist: 0 }).flexion ?? 0,
      0,
      0,
    ];
  }
  return joints;
}
