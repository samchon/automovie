import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The point of a world-anchored plant, read before hip FK; undefined for a
 * leg with no such plant. A present plant always holds a point.
 */
export function worldPlant(
  goal: IAutoMovieHumanLimbGoal | undefined,
): IAutoMovieVector3 | undefined {
  return goal?.planted === true && goal.on === undefined
    ? goal.point
    : undefined;
}
