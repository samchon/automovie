import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResult,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { prepareReadHumanEntry } from "../human-performance-reading/prepareReadHumanEntry";

/**
 * The action an intent follows, or rides, with its admission of a start and
 * the state it is left in.
 */
export interface ICarrier {
  before: IAutoMovieScheduleEntry | undefined;
  previous: IAutoMovieMotionHumanSegment | undefined;
  admit: (start: number) => IAutoMovieResult<null, IAutoMovieMotionError>;
  entry: ReturnType<typeof prepareReadHumanEntry>;
}
