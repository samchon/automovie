import type { IAutoMovieError } from "../errors/IAutoMovieError";
import type { IAutoMovieMesh } from "../model/IAutoMovieMesh";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMoviePartPose } from "./IAutoMoviePartPose";

/**
 * Prepared pose reader pinned to one accepted part-model session revision.
 *
 * Retains its bound snapshot across later session edits or close until `close()` is called.
 */
export interface IAutoMoviePartReader {
  /** Session revision pinned when this reader was prepared. */
  readonly revision: number;

  /**
   * Evaluate requested ports and controls at the given absolute control values.
   *
   * Omitted controls take their rest pose or stated follower law. Returns a stale
   * error after `close()`.
   *
   * @param from Control values from which the model moves here. A latch that is shut both there
   *   and here keeps its coordinate where it is there, and another value is told as a finding.
   *   Absent, the pose stands alone and every latch holds what it finds.
   */
  pose(
    values: Readonly<Record<string, number>>,
    from?: Readonly<Record<string, number>>,
  ): IAutoMovieResult<IAutoMoviePartPose, IAutoMovieError, IAutoMoviePartPose | null>;

  /**
   * Evaluate compiled drawn-only webs at the given absolute control values, updating only
   * strips whose anchor links changed since the previous call (#8841).
   *
   * Returns a stale error after `close()`.
   */
  webs?(
    values: Readonly<Record<string, number>>,
  ): IAutoMovieResult<
    Readonly<Record<string, IAutoMovieMesh>>,
    IAutoMovieError,
    Readonly<Record<string, IAutoMovieMesh>> | null
  >;

  /** Release this reader's pinned snapshot and any retained resources. */
  close(): void;
}
