import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

export function plant(
  goal: IAutoMovieHumanLimbGoal | undefined,
): IAutoMovieVector3 | undefined {
  return goal?.planted && goal.on === undefined ? goal.point : undefined;
}
