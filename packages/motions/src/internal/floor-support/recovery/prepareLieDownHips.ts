import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import type { ILieDownHipsPrepared } from "./ILieDownHipsPrepared";

/**
 * The pelvis's floor place the body goes down over: the hips joint of the
 * posture it starts from, the stand or the posture the entry displays.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The reader of the plan's `hips`, at the posture the body starts from.
 */
export function prepareLieDownHips(
  prepared: ILieDownHipsPrepared,
): (from: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const rest: IAutoMovieVector3 =
    prepared.body.rest[AutoMovieEngineBoneIndex.hips]!;
  return (from: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      from.root,
      AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(from), rest),
    );
}
