import type {
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieScheduleCallbackError,
  IAutoMovieScheduleSite,
  IAutoMovieScheduleWalk,
} from "@automovie/interface";

/** Placement walk with the active site and a reader for production laws. */
export interface ISchedulePlacementWalk extends IAutoMovieScheduleWalk.IWalk {
  site: (() => IAutoMovieScheduleSite) | undefined;
  read<ValueT>(
    axis: IAutoMovieScheduleCallbackError["axis"],
    law: () => ValueT,
  ): IAutoMovieResult<ValueT, IAutoMovieError.Mapper["schedule"], null>;
}
