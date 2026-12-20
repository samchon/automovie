import type { IAutoMovieMotionCase } from "./IAutoMovieMotionCase";
import type { IAutoMovieMotionSlotSelector } from "./IAutoMovieMotionSlotSelector";

/** Select one nested call from a finite set of labels. */
export interface IAutoMovieMotionChoice {
  /** The operation to lower. */
  readonly type: "choice";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Name of an external label or a test of an earlier result. */
  readonly selector: string | IAutoMovieMotionSlotSelector;

  /**
   * Distinct allowed labels in declaration order. A result test requires
   * exactly the labels documented on its selector.
   *
   * @minItems 1
   * @uniqueItems
   */
  readonly labels: readonly string[];

  /**
   * Exactly one call per allowed label. If every call selects a scalar port,
   * this choice itself produces a scalar for later commands.
   *
   * @minItems 1
   */
  readonly cases: readonly IAutoMovieMotionCase[];
}
