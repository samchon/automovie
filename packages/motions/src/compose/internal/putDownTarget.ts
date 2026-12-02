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
import { preparePutDownTargetSocketFrame } from "./putDownTargetSocketFrame";
import { preparePutDownTargetWorldSocket } from "./putDownTargetWorldSocket";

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
      AutoMovieEngineRigidTransform.compose(
        AutoMovieEngineRigidTransform.bone(frames(pose())[bone]!),
        on.offset,
      );
  }

  const destination: IAutoMovieRigidTransform = preparePutDownTargetWorldSocket(
    context.prop(onto.prop),
    onto.point,
  )(context.offset);
  if (onto.via === undefined)
    return (): IAutoMovieRigidTransform => destination;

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
  const placing: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(
      destination.position,
      AutoMovieEngineQuaternion.rotateVector(rotation, source.position),
    ),
    rotation,
  };
  return (): IAutoMovieRigidTransform => placing;
}

/*
 * The supplier of the body's pose at the entry.
 */
type OfPose = () => IAutoMoviePose;
