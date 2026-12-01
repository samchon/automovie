import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { formHumanLegGoal } from "./formHumanLegGoal";

/*
 * Original cold heading, current knee and actual bearing-contact admission
 * order.
 */
export function humanLegGoalAt(
  body: IAutoMovieMotionHumanBody,
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  side: AutoMovieHumanSide,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  planted: boolean,
  heading: number = humanFootHeading(rotation),
): IAutoMovieHumanLimbGoal {
  const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.knee(
    body,
    posture,
    side,
    heading,
  );
  return formHumanLegGoal(
    point,
    rotation,
    bend,
    planted ? humanFootOffset(body, side, "mtp") : undefined,
  );
}
