import type { IAutoMovieBeatEndState } from "../harness/IAutoMovieBeatEndState";
import type { IAutoMovieCompiledDefinedShotFailure } from "./IAutoMovieCompiledDefinedShotFailure";
import type { IAutoMovieCompiledDefinedShotSuccess } from "./IAutoMovieCompiledDefinedShotSuccess";

/**
 * What `compileDefinedShot` returns for one registered shot: the compiled
 * source with its measured continuity, contract realization and physics advice,
 * or the diagnostics of the first phase that failed.
 *
 * The phases run in order: registration, build, program contract and advice,
 * stage, blocking, resumed stage, performance, contract realization, and
 * continuity. An exception from the builder or any later phase is translated
 * into a diagnostic rather than thrown, so a caller handles one value.
 */
export type IAutoMovieCompiledDefinedShot =
  | IAutoMovieCompiledDefinedShotSuccess
  | IAutoMovieCompiledDefinedShotFailure;

/** Named shapes of `IAutoMovieCompiledDefinedShot`. */
export namespace IAutoMovieCompiledDefinedShot {
  /**
   * The `continuity` of the `success: true` variant of
   * `IAutoMovieCompiledDefinedShot`.
   */
  export interface ISuccessContinuity {
    /**
     * State at shot-local time zero. When the runtime supplied a previous beat,
     * each actor present in both keeps that beat's gait phase, root velocity,
     * foot plants and mount.
     */
    opening: IAutoMovieBeatEndState;

    /** State at the exclusive shot end, the next beat's `previous`. */
    closing: IAutoMovieBeatEndState;
  }
}
