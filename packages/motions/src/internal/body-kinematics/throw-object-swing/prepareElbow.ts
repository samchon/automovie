import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieMotionHumanPosture,
  IAutoMovieHumanLimbGoal,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { ISwing as IThrowObjectSwingSwing } from "./ISwing";
import { prepareHumanElbowPlace } from "../prepareHumanElbowPlace";
import {
  prepareHumanFramePoint,
} from "../../reference-frames/prepareHumanFramePoint";
import { ZERO } from "../../reference-frames/ZERO";
import { RIGHT } from "./RIGHT";

/**
 * The ball arm's elbow, placed for a bowl alone.
 */
export function prepareElbow(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  style: IAutoMovieMotionHumanThrowObjectForm.Style,
): IThrowObjectSwingSwing["elbow"] {
  if (style !== "bowling")
    return (
      _posture: IAutoMovieMotionHumanPosture,
      goal: IAutoMovieHumanLimbGoal,
    ): IAutoMovieHumanLimbGoal => goal;
  const place = prepareHumanElbowPlace(body, side);
  return (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
  ): IAutoMovieHumanLimbGoal => {
    const right: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: ZERO,
      yaw: posture.yaw,
    })(RIGHT);
    return place(posture, goal, (along: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.cross(along, right),
    );
  };
}
