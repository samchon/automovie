import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { resolveStatement } from "../internal/staging-reading/resolveStatement";

/** Read one more statement against a staging that was already read. */
export namespace AutoMovieKinematicsStatementResolving {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The statement. A group, a cycle, a choice or an instant gives no value. */
    readonly statement: IAutoMovieStagingStatement;
  }

  /**
   * Give a statement the same form that those of the staging have.
   *
   * Its names mean what they mean outside every group and cycle of the staging,
   * and its numbers and its rank are read by the same rules. The staging does not
   * change and no movement follows from it, so a finished motion can be asked
   * something new, such as a condition of a test or a frame that a camera follows,
   * without compiling it again.
   *
   * A part that cannot be read is told and left out, as in the reading of a
   * staging, and the rest is given with the finding. There is no value when the
   * statement as a whole cannot be read, or when it names a moment that the
   * staging does not have, because nothing gives that moment a second. This
   * rebuilds the staging context. Use {@link prepare} for several questions.
   */
  export function resolve(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieResolvedStatement, IAutoMovieResolvedStatement | null> {
    return resolveStatement(props);
  }

  /**
   * Ask successive questions of one unchanged staging. The first question
   * reconstructs its names, moments and bounds. Each question reads its own
   * operands and returns its own findings. Prepare again after editing the staging.
   */
  export function prepare(
    staging: IAutoMovieResolvedStaging,
  ): (statement: IAutoMovieStagingStatement) => ReturnType<typeof resolve> {
    let ask: ReturnType<typeof resolveStatement.prepare> | undefined;
    return (statement) => (ask ??= resolveStatement.prepare(staging))(statement);
  }
}
