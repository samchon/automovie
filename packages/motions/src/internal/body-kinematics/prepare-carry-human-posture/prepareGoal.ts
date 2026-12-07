import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanCarryHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IGoal } from "./IGoal";
import { prepareCarried } from "./prepareCarried";

/**
 * A world goal carried by the frame.
 * Parameter goal: The goal when the frame was at `origin`.
 * Parameter origin: The carrying frame then.
 * Returns: The reader of the goal from the frame and its turn since.
 */
export function prepareGoal(
  goal: IAutoMovieHumanLimbGoal,
  origin: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
): IGoal["carry"] {
  const point: ReturnType<typeof prepareCarried> = prepareCarried(
    goal.point,
    origin,
  );
  const bend: ReturnType<typeof prepareCarried> = prepareCarried(
    goal.bend,
    origin,
  );
  return (
    frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
    turn: IAutoMovieQuaternion,
  ): IAutoMovieHumanLimbGoal => ({
    ...goal,
    point: point(frame, turn),
    bend: bend(frame, turn),
    ...(goal.rotation === undefined
      ? {}
      : {
          rotation: AutoMovieEngineQuaternion.multiply(turn, goal.rotation),
        }),
  });
}
