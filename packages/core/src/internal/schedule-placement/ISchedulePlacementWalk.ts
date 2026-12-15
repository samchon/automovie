import type {
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieScheduleCallbackError,
  IAutoMovieScheduleEntry,
  IAutoMovieScheduleSite,
  IAutoMovieScheduleWalk,
} from "@automovie/interface";

/** Placement walk with the active site and a reader for production laws. */
export interface ISchedulePlacementWalk extends IAutoMovieScheduleWalk.IWalk {
  /** Only the resolver owns an index over its stable, admitted intents. */
  placedByAnchor?: Map<string, IAutoMovieScheduleEntry>;
  site: (() => IAutoMovieScheduleSite) | undefined;
  errors: IAutoMovieError.Mapper["schedule" | "motion"][];
  warnings: IAutoMovieError.Mapper["schedule" | "motion"][];
  previewEnd: number;
  read<ValueT>(
    axis: IAutoMovieScheduleCallbackError["axis"],
    law: () => ValueT,
  ): IAutoMovieResult<ValueT, IAutoMovieError.Mapper["schedule" | "motion"], null>;
}
