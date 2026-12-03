import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPutDown,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { preparePutDownTargetSocketFrame } from "./preparePutDownTargetSocketFrame";
import { preparePutDownTargetWorldSocket } from "./preparePutDownTargetWorldSocket";

/*
 * The prop's fixed placing frame, or undefined for a free world placement.
 * Parameter context: The authored destination, body, props and entry second.
 * Returns: The placing frame, world metres and a unit quaternion, at the
 * synchronous supplier of the body at that entry, including a prospective
 * grasp's stance, evaluated only for a bone-mounted destination.
 * On onto when either named socket is absent.
 */
export function preparePutDownTarget(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
    "params" | "body" | "prop" | "offset"
  >,
): (pose: OfPose) => IAutoMovieRigidTransform | undefined {
  const onto: IAutoMovieMotionHumanPutDown.IParams["onto"] =
    context.params.onto;
  if (onto === undefined) {
    const on: IAutoMovieMotionHumanPutDown.IParams["on"] = context.params.on;
    if (on === undefined) return (): undefined => undefined;
    const bone: number = AutoMovieEngineBoneIndex[on.bone];
    const frames: IHumanPoseBones = preparePoseBones(context.body, [on.bone]);
    return (pose: OfPose): IAutoMovieRigidTransform =>
      AutoMovieEngineRigidTransform.prepareCompose(
        AutoMovieEngineRigidTransform.bone(frames(pose())[bone]!),
      )(on.offset);
  }

  const placing: IAutoMovieRigidTransform = preparePutDownSocketTarget(
    context,
    onto,
  );
  return (): IAutoMovieRigidTransform => placing;
}

/*
 * The fixed world frame a prop takes on the receiver's socket.
 */
export function preparePutDownSocketTarget(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
    "params" | "prop" | "offset"
  >,
  onto: NonNullable<IAutoMovieMotionHumanPutDown.IParams["onto"]>,
): IAutoMovieRigidTransform {
  const destination: IAutoMovieRigidTransform = preparePutDownTargetWorldSocket(
    context.prop(onto.prop),
    onto.point,
  )(context.offset);
  if (onto.via === undefined) return destination;

  const source: IAutoMovieRigidTransform = preparePutDownTargetSocketFrame(
    context.prop(context.params.prop),
    onto.via,
  )(context.offset);
  const rotation: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        destination.rotation,
        AutoMovieEngineQuaternion.inverse(source.rotation),
      ),
    );
  return {
    position: AutoMovieEngineVector3.subtract(
      destination.position,
      AutoMovieEngineQuaternion.rotateVector(rotation, source.position),
    ),
    rotation,
  };
}

/*
 * The supplier of the body's pose at the entry.
 */
type OfPose = () => IAutoMoviePose;
