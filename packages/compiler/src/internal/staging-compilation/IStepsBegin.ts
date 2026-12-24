import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IHappened } from "./IHappened";
import type { ILegAsked } from "./ILegAsked";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { ITimed } from "./ITimed";

/** From where the steps of one movement go on, and how far they are needed. */
export interface IStepsBegin {
  /** Tells what has touched in this movement before, for a staging in the numbers of the leg. */
  readonly happened: (
    staging: IAutoMovieResolvedStaging,
  ) => IAutoMovieStagingResult<IHappened>;

  /** Tells which bodies begin and what is finished, for a staging with its tracks. */
  readonly open: (timed: ITimed) => IAutoMovieStagingResult<IOpenedLeg>;

  /** Tells the second from which on no step needs work, as far as the movement is worked out. */
  readonly ends: (progress: ILegAsked.IProgress) => number;

  /**
   * Gives the same for the movement in which some statements are silent.
   *
   * @param silent Their numbers.
   */
  readonly beside: (silent: ReadonlySet<number>) => IStepsBegin;
}
