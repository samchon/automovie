import type {
  IAutoMovieCompilerOwner,
  IAutoMovieStagedState,
  IAutoMovieStagingDemand,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";

/** Which declared staging is compiled, and from what it goes on. */
export interface ICompilationInput {
  readonly id: string;

  /** The declarations around it, outermost first. */
  readonly scope: readonly IAutoMovieCompilerOwner[];

  /**
   * The state just before the second of the join, or null when nothing went before. It
   * stands in place of the earlier motion, so a change behind the join compiles nothing.
   */
  readonly continues: IAutoMovieStagedState | null;

  /** Optional consumer demand narrowing horizon, tolerance, outputs or report. */
  readonly demand?: IAutoMovieStagingDemand;

  /** Part scenes can bind different carriers to identical staged bodies. */
  readonly ridingSupports?: readonly IAutoMovieStagingRidingSupport[];
}
