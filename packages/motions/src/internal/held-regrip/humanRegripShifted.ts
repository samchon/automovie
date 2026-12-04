import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanGraspTarget } from "../../compose/internal/HumanGraspTarget";
import { humanRegripSite } from "./humanRegripSite";
import { prepareHumanGraspHand } from "../../compose/internal/prepareHumanGraspHand";

/*
 * Where a grip of another site would hold the prop, in the grip frame.
 */
export function humanRegripShifted(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: IAutoMovieMotionHumanProp,
  frame: IAutoMovieRigidTransform,
  id: string,
  socket: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  humanRegripSite(prop, id);
  const wrist: IAutoMovieMotionHumanHand.IWrist = prepareHumanGraspHand(
    context.body,
    side,
  )(HumanGraspTarget(prop, id).at(frame));
  const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    wrist.rotation,
  );
  return {
    position: AutoMovieEngineVector3.subtract(
      AutoMovieEngineQuaternion.rotateVector(
        back,
        AutoMovieEngineVector3.subtract(frame.position, wrist.point),
      ),
      socket,
    ),
    rotation: AutoMovieEngineQuaternion.multiply(back, frame.rotation),
  };
}
