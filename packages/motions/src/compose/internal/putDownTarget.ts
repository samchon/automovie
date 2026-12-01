import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPutDown,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { putDownTargetSocketFrame } from "./putDownTargetSocketFrame";
import { putDownTargetWorldSocket } from "./putDownTargetWorldSocket";

/*
 * The prop's fixed placing frame, or undefined for a free world placement.
 * Parameter context: The authored destination, body, props and entry second.
 * Parameter pose: The synchronous supplier of the body at that entry, including a
 * prospective grasp's stance, evaluated only for a bone-mounted destination.
 * Returns: The placing frame, world metres and a unit quaternion.
 * On onto when either named socket is absent.
 */
export function putDownTarget(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
    "params" | "body" | "prop" | "start"
  >,
  pose: OfPose,
): IAutoMovieRigidTransform | undefined {
  const onto: IAutoMovieMotionHumanPutDown.IParams["onto"] =
    context.params.onto;
  if (onto === undefined) {
    const on: IAutoMovieMotionHumanPutDown.IParams["on"] = context.params.on;
    if (on === undefined) return undefined;
    return AutoMovieEngineRigidTransform.compose(
      AutoMovieEngineRigidTransform.bone(
        poseBones(
          context.body,
          pose(),
          undefined,
          new Set<AutoMovieHumanoidBone>([on.bone]),
        ).get(on.bone)!,
      ),
      on.offset,
    );
  }

  const destination: IAutoMovieRigidTransform = putDownTargetWorldSocket(
    context.prop(onto.prop),
    onto.point,
    context.start,
  );
  if (onto.via === undefined) return destination;

  const source: IAutoMovieRigidTransform = putDownTargetSocketFrame(
    context.prop(context.params.prop),
    onto.via,
    context.start,
  );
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
