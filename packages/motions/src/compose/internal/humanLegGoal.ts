import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanLegGoalAt } from "./humanLegGoalAt";

/*
 * The limb goal that puts a foot on a placement.
 * Parameter body: The body.
 * Parameter posture: The posture whose root carries the knee's rest place.
 * Parameter side: The leg.
 * Parameter placement: The foot's placement.
 * Parameter planted: Whether the foot bears on the floor.
 * Returns: The goal.
 */
export function humanLegGoal(
  body: IAutoMovieMotionHumanBody,
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  side: AutoMovieHumanSide,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  planted: boolean,
): IAutoMovieHumanLimbGoal {
  const point: IAutoMovieVector3 = placement.ankle;
  const rotation: IAutoMovieQuaternion = placement.rotation;
  return humanLegGoalAt(
    body,
    posture,
    side,
    point,
    rotation,
    planted,
    humanFootHeading(placement.rotation),
  );
}
