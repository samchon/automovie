import type { IAutoMovieCompilerFinding } from "../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { AutoMovieStagingFindingKind } from "../staging/report/AutoMovieStagingFindingKind";
import type { IAutoMovieStaging } from "../staging/IAutoMovieStaging";
import type { IAutoMovieStagingCompilation } from "../staging/report/IAutoMovieStagingCompilation";
import type { IAutoMovieStagingContinuation } from "../staging/compiled/IAutoMovieStagingContinuation";
import type { IAutoMovieCompilerSelection } from "./IAutoMovieCompilerSelection";

/** Compile stagings of one entry. What is played needs no compiler afterwards. */
export interface IAutoMovieCompilerStaging {
  /**
   * Compile one staging into a motion and a report.
   *
   * Findings stand at the author's own lines. The same request is answered
   * without computing it again until an edit reaches it. An edit computes only
   * the parts that it reaches.
   *
   * Each part of the work is told to the session's observer as a service named
   * `staging.<part>`, when it begins and when it ends. A part that works for one
   * statement adds a space and the statement: its ids joined with `/`, then `#`
   * and its passes joined with `.`.
   */
  compile(
    request: IAutoMovieCompilerStaging.IRequest,
  ): IAutoMovieResult<
    IAutoMovieStagingCompilation,
    IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | "stale">,
    null
  >;
}
export namespace IAutoMovieCompilerStaging {
  /** What is asked. */
  export interface IRequest {
    /** The staging: its id, a selection, or a declaration used only here. */
    readonly staging: string | IAutoMovieStaging | IAutoMovieCompilerSelection<"staging">;

    /**
     * The motion that it continues. A body of the same id and the same rig that
     * states no `start` then begins in the state of that second, with its speeds
     * and its loose parts. Absent, nothing went before.
     */
    readonly continues?: IAutoMovieStagingContinuation;
  }
}
