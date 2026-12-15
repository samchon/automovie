import type {
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareBuildup } from "../internal/buildup/prepareBuildup";
import { resolveBuildup } from "../internal/buildup/resolveBuildup";

/** Answers about what a staged build-up shows at each stage. */
export namespace AutoMovieCoreBuildup {
  /**
   * Prepare all part intervals once and resolve stages by id.
   *
   * Reports the same findings as {@link resolve} for the build-up itself.
   *
   * @param buildup Stages in completion order and the staged parts.
   * @returns The admitted build-up, whose `at` reads one stage.
   */
  export function prepare(
    buildup: IAutoMovieBuildup,
  ): IAutoMovieResult<IAutoMovieBuildup.IPrepared, IAutoMovieConstraintError, null> {
    return prepareBuildup(buildup);
  }

  /**
   * Report which parts stand once one stage of a build-up completes.
   *
   * A part stands at stage `i` when it enters at or before `i`, a null `enters`
   * counting as before the first, and does not leave at or before `i`. Parts
   * keep input order and identity.
   *
   * Reports a duplicated stage id, a part naming an undeclared stage, a
   * `leaves` not strictly after `enters`, or an undeclared asked stage.
   *
   * @param buildup Stages in completion order and the staged parts.
   * @param stage Id of the completed stage.
   * @returns The stage, its position and the parts present and absent.
   */
  export function resolve(
    buildup: IAutoMovieBuildup,
    stage: string,
  ): IAutoMovieResult<IAutoMovieBuildupState, IAutoMovieConstraintError, null> {
    return resolveBuildup(buildup, stage);
  }
}
