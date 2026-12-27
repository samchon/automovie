import type { IAutoMovieError } from "../errors/IAutoMovieError";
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
   */
  pose(
    values: Readonly<Record<string, number>>,
  ): IAutoMovieResult<IAutoMoviePartPose, IAutoMovieError, IAutoMoviePartPose | null>;

  /** Release this reader's pinned snapshot and any retained resources. */
  close(): void;
}
