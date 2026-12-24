import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieStagingPace,
} from "@automovie/interface";

import type { IBaseKey } from "./IBaseKey";

/** What one base says about one coordinate, or about the place or the attitude of a root. */
export interface IBaseUse {
  /** Its name for a refusal. */
  readonly name: string;

  /** Seconds in which it counts. */
  readonly interval: IAutoMovieMotionInterval;

  /** Seconds over which it takes over from what was there, 0 for none. */
  readonly ramp: number;

  readonly pace: AutoMovieResolvedNumbers<IAutoMovieStagingPace>;

  /** Its keys, strictly rising in time. There is at least one. */
  readonly keys: readonly IBaseKey[];
}
