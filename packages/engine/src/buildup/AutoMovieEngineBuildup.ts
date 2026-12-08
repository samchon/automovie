import type {
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
} from "@automovie/interface";

import { resolveBuildup } from "../internal/buildup/resolveBuildup";

/** Answers about what a staged build-up shows at each stage. */
export namespace AutoMovieEngineBuildup {
  /**
   * Report which parts stand once one stage of a build-up completes.
   *
   * A part stands at stage `i` when it enters at or before `i`, a null `enters`
   * counting as before the first, and does not leave at or before `i`. Parts
   * keep input order and identity.
   *
   * Throws for a duplicated stage id, a part naming an undeclared stage, a
   * `leaves` not strictly after `enters`, or an undeclared asked stage.
   *
   * @param buildup Stages in completion order and the staged parts.
   * @param stage Id of the completed stage.
   * @returns The stage, its position and the parts present and absent.
   */
  export function resolve(
    buildup: IAutoMovieBuildup,
    stage: string,
  ): IAutoMovieBuildupState {
    return resolveBuildup(buildup, stage);
  }
}
