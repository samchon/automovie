import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { formHumanLegGoal } from "./formHumanLegGoal";

/*
 * Original cold heading, current knee and actual bearing-contact admission
 * order.
 */
export function prepareHumanLegGoalAt(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  planted: boolean,
  heading?: number,
) => IAutoMovieHumanLimbGoal {
  const joint: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "mtp",
  )();
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
    heading: number = humanFootHeading(rotation),
  ): IAutoMovieHumanLimbGoal =>
    formHumanLegGoal(
      point,
      rotation,
      AutoMovieMotionHumanBend.knee(body, posture, side, heading),
      planted ? joint : undefined,
    );
}
