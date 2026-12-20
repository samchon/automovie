import type {
  IAutoMovieCrowdAgent,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Identify waypoint arrays even when they carry point fields. */
export function isPath(
  goal: IAutoMovieCrowdAgent["goal"],
): goal is readonly IAutoMovieVector3[] {
  return Array.isArray(goal);
}
