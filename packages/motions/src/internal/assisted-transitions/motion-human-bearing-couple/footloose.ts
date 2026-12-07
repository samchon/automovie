import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import type { ILocal } from "./ILocal";
import { prepareLocal } from "./prepareLocal";

/**
 * A posture whose planted feet go with the body: each leg's world goal (its
 * point, bend and rotation) re-expressed in the pelvis's frame as the pose
 * places it (`on: "hips"`), so it lies where it was while the pelvis stays and
 * rides the pelvis once it moves, as a ridden body's goals ride its frame
 * (`carryHumanPosture`); it no longer bears on the floor (`planted`). A goal
 * already attached to a bone is kept as it is.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Parameter pose: Its resolved pose, which places the pelvis.
 * Returns: The posture with its legs riding the pelvis.
 */
export function footloose(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  pose: IAutoMoviePose,
): IAutoMovieMotionHumanPosture {
  const { unturn, local }: ILocal = prepareLocal(
    preparePoseBones(body, ["hips"])(pose)[AutoMovieEngineBoneIndex.hips]!,
  );
  function loosed(
    goal: IAutoMovieHumanLimbGoal | undefined,
  ): IAutoMovieHumanLimbGoal | undefined {
    if (goal === undefined || goal.on !== undefined) return goal;
    const { planted: _planted, ...kept }: IAutoMovieHumanLimbGoal = goal;
    return {
      ...kept,
      on: "hips",
      point: local(goal.point),
      bend: local(goal.bend),
      ...(goal.rotation === undefined
        ? {}
        : {
            rotation: AutoMovieEngineQuaternion.multiply(unturn, goal.rotation),
          }),
    };
  }
  const leftLeg: IAutoMovieHumanLimbGoal | undefined = loosed(
    posture.limbs.leftLeg,
  );
  const rightLeg: IAutoMovieHumanLimbGoal | undefined = loosed(
    posture.limbs.rightLeg,
  );
  return {
    ...posture,
    limbs: {
      ...posture.limbs,
      ...(leftLeg === undefined ? {} : { leftLeg }),
      ...(rightLeg === undefined ? {} : { rightLeg }),
    },
  };
}
