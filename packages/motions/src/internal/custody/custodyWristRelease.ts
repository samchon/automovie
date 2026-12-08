import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { translatedGrip } from "./translatedGrip";

/**
 * Lay a prop's release at a wrist landmark, retaining its held attitude.
 */
export function custodyWristRelease(
  context: IAutoMovieMotionHumanActionContext,
  prop: (IAutoMovieMotionHumanCustody.IWristRelease)["prop"], side: (IAutoMovieMotionHumanCustody.IWristRelease)["side"], landmark: (IAutoMovieMotionHumanCustody.IWristRelease)["landmark"], point: (IAutoMovieMotionHumanCustody.IWristRelease)["point"], time: (IAutoMovieMotionHumanCustody.IWristRelease)["time"],
): IAutoMovieMotionHumanCustody.IWristReleaseFrame {
  const shoulder: AutoMovieHumanoidBone = `${side}UpperArm`;
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const local: IAutoMovieVector3 = AutoMovieMotionHumanFrame.armOffset(
    context,
    side,
    landmark,
  );
  let release: IAutoMovieRigidTransform;
  let forward: IAutoMovieVector3;
  if (time === undefined) {
    const bones: IAutoMovieResolvedBones = context.body.poseResolution
      .prepareBones([shoulder, hand])
      .map(context.entry.pose);
    const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    })(context.entry.posture.yaw);
    const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      bones[AutoMovieEngineBoneIndex[shoulder]]!.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(heading, local),
    );
    release = translatedGrip(
      context.prop(prop).frame(context.offset),
      bones[AutoMovieEngineBoneIndex[hand]]!.worldPosition,
      wrist,
    );
    forward = AutoMovieEngineQuaternion.rotateVector(heading, { x: 0, y: 0, z: 1 });
  } else {
    const before: ReturnType<typeof prepareHumanBeneath> = prepareHumanBeneath(
      context,
    );
    const shoulderFrame: IAutoMovieRigidTransform = prepareHumanFrame(context, {
      type: "link",
      link: shoulder,
    })(before).at(time);
    const handFrame: IAutoMovieRigidTransform = prepareHumanFrame(context, {
      type: "link",
      link: hand,
    })(before).at(time);
    const held: IAutoMovieRigidTransform = prepareHumanFrame(context, {
      type: "held",
      prop,
    })(before).at(time);
    const floor: IAutoMovieMotionHumanFrame.IFloor = AutoMovieMotionHumanFrame.floor(
      shoulderFrame.position,
      context.entry.posture.yaw,
    );
    release = translatedGrip(held, handFrame.position, floor.point(local));
    forward = floor.forward;
  }
  return {
    release,
    centre: AutoMovieEngineRigidTransform.preparePoint(release)(point),
    forward,
  };
}
