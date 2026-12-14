import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGraspTargetModel } from "../grasp-target/prepareHumanGraspTargetModel";
import { prepareHumanGraspHand } from "../grasp-target/prepareHumanGraspHand";

/** Locate the admitted shifted grip on the prop's rigid geometry. */
export function prepareHumanRegripShift(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: IAutoMovieMotionHumanProp,
  frame: IAutoMovieRigidTransform,
  site: IAutoMovieAffordance,
  socket: IAutoMovieVector3,
  filmTime: number = context.offset,
): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  const grasp: ReturnType<typeof prepareHumanGraspTargetModel> = prepareHumanGraspTargetModel(
    prop,
    site,
    filmTime,
  );
  if (!grasp.success) return grasp;
  const wrist: IAutoMovieMotionHumanHand.IWrist = prepareHumanGraspHand(
    context.body,
    side,
  )(grasp.value.at(frame));
  const back: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    wrist.rotation,
  );
  const value: IAutoMovieRigidTransform = {
    position: AutoMovieCoreVector3.subtract(
      AutoMovieCoreQuaternion.rotateVector(
        back,
        AutoMovieCoreVector3.subtract(frame.position, wrist.point),
      ),
      socket,
    ),
    rotation: AutoMovieCoreQuaternion.multiply(back, frame.rotation),
  };
  return { ...grasp, value };
}
