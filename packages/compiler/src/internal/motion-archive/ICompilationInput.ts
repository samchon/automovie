import type { IAutoMovieCompilerOwner, IAutoMovieStagingContinuation } from "@automovie/interface";

/** Which declared staging is compiled, and from what it goes on. */
export interface ICompilationInput {
  readonly id: string;

  /** The declarations around it, outermost first. */
  readonly scope: readonly IAutoMovieCompilerOwner[];

  /**
   * Null when nothing went before.
   *
   * @todo The state just before the second of the join has to stand here in place of
   *   the motion, so that a change behind the join compiles nothing. The engine has no
   *   function yet that reads this state.
   */
  readonly continues: IAutoMovieStagingContinuation | null;
}
