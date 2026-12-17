import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";

/** A repeated row of operations, published after the fixed parts in row order. */
export interface IAutoMovieMotionHumanEach {
  /**
   * Index of the flat operand array in this occurrence's groups.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly index: number;

  /**
   * Operation kinds in one row. The operand count must be a multiple of the
   * row width. An empty group contributes no parts.
   *
   * @minItems 1
   */
  readonly operations: readonly [
    IAutoMovieMotionHumanOperand["type"],
    ...IAutoMovieMotionHumanOperand["type"][],
  ];

  /**
   * Bind one shared layer over these earlier slots for the entire group.
   * A missing or refused prerequisite skips even the live group lookup.
   * Only available after the fixed parts.
   */
  readonly over?: readonly number[];

  /**
   * Normally evaluate after the fixed parts on the final context. Before
   * the base, use the original context and withhold the results until final
   * assembly. A refused prerequisite can prevent their publication.
   *
   * @default "afterParts"
   */
  readonly at?: "beforeBase" | "afterParts";
}
