import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

/**
 * Whether a goal rides a bone of a side.
 */
export function ridesSide(
  goal: IAutoMovieHumanLimbGoal,
  side: AutoMovieHumanSide,
): boolean {
  return goal.on !== undefined && goal.on.startsWith(side);
}
