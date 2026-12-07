import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanFitBalanceCentre } from "../balance/prepareHumanFitBalanceCentre";
import type { IHumanFitGoalsReading } from "./IHumanFitGoalsReading";
import { prepareHumanFitGoalsAngle } from "./prepareHumanFitGoalsAngle";

/**
 * Read the goals on resolved bones.
 * Parameter body: The body and its mass model.
 * Parameter angles: The angle goals.
 * Parameter centre: The requested mass centre, if any.
 * Returns: The reader of the radians and world metres from the displayed bones.
 * If an angle or point is invalid, or an angle has a zero ray.
 */
export function prepareHumanFitGoalsRead(
  body: IAutoMovieMotionHumanBody,
  angles: readonly IAutoMovieMotionHumanFitGoals.IAngle[],
  centre?: IAutoMovieMotionHumanFitGoals.ICentre,
): (bones: IAutoMovieResolvedBones) => IHumanFitGoalsReading {
  const read = angles.map((target) => prepareHumanFitGoalsAngle(target));
  const mass: ReturnType<typeof prepareHumanFitBalanceCentre> | undefined =
    centre === undefined ? undefined : prepareHumanFitBalanceCentre(body);
  return (bones: IAutoMovieResolvedBones): IHumanFitGoalsReading => ({
    angles: read.map((angle): number => angle(bones)),
    ...(mass === undefined ? {} : { centre: mass(bones) }),
  });
}
