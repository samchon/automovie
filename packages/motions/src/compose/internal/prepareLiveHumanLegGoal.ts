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
import { prepareHumanLegGoalAt } from "../../internal/leg-placement/prepareHumanLegGoalAt";

/*
 * The limb goal that puts a foot on a placement.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Returns: The reader of the goal from the posture whose root carries the
 * knee's rest place, the foot's placement and whether the foot bears on the
 * floor.
 */
export function prepareLiveHumanLegGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  planted: boolean,
) => IAutoMovieHumanLimbGoal {
  const goal: (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
    heading?: number,
  ) => IAutoMovieHumanLimbGoal = prepareHumanLegGoalAt(body, side);
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    placement: IAutoMovieMotionHumanFoot.IPlacement,
    planted: boolean,
  ): IAutoMovieHumanLimbGoal =>
    goal(
      posture,
      placement.ankle,
      placement.rotation,
      planted,
      humanFootHeading(placement.rotation),
    );
}
