import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import type { IHumanBeneathLimbKey } from "./IHumanBeneathLimbKey";
import type { IHumanBeneathLimbKeys } from "./IHumanBeneathLimbKeys";
import type { IHumanLimbKey } from "./IHumanLimbKey";

/*
 * A goal as the key a limb track fits: on the pose the parts beneath show at
 * its second, with the middle joint's place there as its pole unless the goal
 * declares one, and with its input's frame as the evaluator reads it then.
 */
export function fitHumanBeneathKey(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanBeneathLimbKeys,
  key: IHumanBeneathLimbKey,
): IHumanLimbKey {
  const pose: IAutoMoviePose = assembleHumanPosture(
    context.body,
    prepareHumanBeneath(context)(key.time),
  ).pose;
  const bones: IAutoMovieSkeletonPoseResolution.IReading =
    context.body.poseResolution.read(pose);
  const middle: IAutoMovieVector3 = bones.bone(
    bones.index(context.body.chains[props.limb]!.chain.lower),
  ).worldPosition;
  const frame: IAutoMovieRigidTransform | undefined =
    props.input === undefined
      ? undefined
      : AutoMovieMotionHumanFrame.at(context, {
          target: props.input.target,
          seconds: key.time - (props.input.delay ?? 0),
        });
  return {
    type: key.type,
    time: key.time,
    goal: {
      point: key.point,
      rotation: key.rotation,
      bend:
        key.bend ??
        (frame === undefined
          ? middle
          : AutoMovieEngineRigidTransform.localPoint(frame, middle)),
    },
    pose,
    ...(key.velocity === undefined ? {} : { velocity: key.velocity }),
    ...(key.after === undefined ? {} : { after: key.after }),
    ...(frame === undefined ? {} : { frame }),
  };
}
