import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanFootPivotPlacement } from "../foot-support/prepareHumanFootPivotPlacement";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";

/**
 * A foot's goal with its heel raised about its toes' joint.
 */
export function prepareRaised(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (goal: IAutoMovieHumanLimbGoal, heel: number) => IAutoMovieHumanLimbGoal {
  const joint: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
    prepareHumanFootPoint(body, side, "mtp")();
  const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(body, side, {
      type: "socket",
      socket: "mtp",
    });
  const offset: ReturnType<typeof prepareHumanFootOffset> =
    prepareHumanFootOffset(body, side, "mtp");
  return (
    goal: IAutoMovieHumanLimbGoal,
    heel: number,
  ): IAutoMovieHumanLimbGoal => {
    const rotation: NonNullable<IAutoMovieHumanLimbGoal["rotation"]> =
      goal.rotation!;
    const lifted: IAutoMovieMotionHumanFoot.IPlacement = pivot(
      joint({ ankle: goal.point, rotation }),
      humanFootHeading(rotation),
      -heel,
    );
    return {
      ...goal,
      point: lifted.ankle,
      rotation: lifted.rotation,
      contact: offset(),
    };
  };
}
