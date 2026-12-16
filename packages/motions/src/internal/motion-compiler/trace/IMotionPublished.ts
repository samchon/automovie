import type { IAutoMovieMotionError } from "@automovie/interface";

import type { IMotionExecution } from "./IMotionExecution";

/** Location and order belong to this publication, even for a shared failure. */
export interface IMotionPublished extends IMotionExecution {
  readonly type: "published";
  readonly severity: "warning" | "error";
  /**
   * Ordinal in the publication stream, preserving duplicate findings.
   *
   * @minimum 0
   */
  readonly ordinal: number;
  /**
   * Earlier ordinal in this schedule pass's refusal stream, when known.
   *
   * @minimum 0
   */
  readonly cause?: number;
  /** Explicit upstream action, even if refused outside this trace. */
  readonly causedBy?: IAutoMovieMotionError.IDroppedAction;
  /**
   * Index before warning filtering, with the warnings array followed by
   * the errors array. The result does not retain their interleaving.
   *
   * @minimum 0
   */
  readonly sourceOrdinal: number;
  readonly filmTime?: number;
  /** End of the refused retry's display prefix in film seconds, absent for a fallback to the original. */
  readonly previewEnd?: number;
}
