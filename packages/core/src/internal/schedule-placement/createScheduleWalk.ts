import type {
  IAutoMovieScheduleLaws,
  IAutoMovieScheduleWalk,
} from "@automovie/interface";

/**
 * A walk with nothing placed.
 *
 * @param laws The production's laws.
 * @returns The walk.
 */
export function createScheduleWalk(
  laws: IAutoMovieScheduleLaws,
): IAutoMovieScheduleWalk.IWalk {
  return {
    laws,
    entries: [],
    interrupted: [],
    anchored: [],
  };
}
