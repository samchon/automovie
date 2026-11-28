import type {
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
} from "@automovie/interface";

import { resolveBuildup } from "./internal/resolveBuildup";

/** Deterministic answers about what a staged build-up shows at each stage. */
export namespace AutoMovieEngineBuildup {
  /**
   * Report which parts stand once one stage of a build-up completes.
   *
   * A part stands at stage `i` when it enters at or before `i`, a null `enters`
   * counting as before the first stage, and does not leave at or before `i`.
   * Every part lands in `present` or `absent`, in input order and as the input
   * record, so the answer maps back to the caller's own parts.
   *
   * The whole build-up is checked first. A stage id declared twice, a part
   * naming an undeclared stage, a part whose `leaves` does not come strictly
   * after its `enters`, and an asked stage the build-up does not declare each
   * throw an `Error`.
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
