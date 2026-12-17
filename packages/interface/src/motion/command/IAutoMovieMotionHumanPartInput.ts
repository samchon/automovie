import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";

/** A live operand to resolve when the enclosing action reaches this part. */
export interface IAutoMovieMotionHumanPartInput {
  /** Obtain the operation from the binding. */
  readonly type: "input";

  /** Expected category of the bound operation. */
  readonly operation: IAutoMovieMotionHumanOperand["type"];

  /**
   * Zero-based position in the binding's operands.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly index: number;

  /**
   * Bind this independent part after timing but before the base. It retains
   * its declared publication slot. It cannot read the base or earlier slots.
   */
  readonly at?: "beforeBase";

  /**
   * On refusal, publish only the base and parts through this input. Skip all
   * remaining commands, final policy fields and assembly-only warnings.
   * A sole early input at the first publication slot still evaluates the
   * base before checking this guard. Use onBaseFailure for a refused base.
   */
  readonly stopOnRefusal?: true;

  /**
   * Return an initial turn's null refusal directly, before reading the
   * remaining layers or publishing the entered posture as a preview.
   */
  readonly abortOnRefusal?: true;

  /**
   * For a hand sequence after the base, leave the grip untouched when
   * there are no digit keys. Inspect the keys only after every prerequisite
   * succeeds and before reading a receiver or creating a layer.
   */
  readonly skipEmpty?: true;

  /**
   * Index of the existing action context for this operation.
   *
   * Omission keeps the enclosing context. Resolve the original object only
   * after the operation's prerequisites succeed and before adding any layer.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly context?: number;

  /**
   * Require all listed earlier outcomes to succeed before resolving any
   * context, layer or live operand. This guard leaves the context unchanged.
   */
  readonly requires?: readonly number[];

  /**
   * Earlier part slots to layer beneath this operation, in application order.
   *
   * Omission keeps the selected context. An empty list creates a fresh layer.
   * A refused or suppressed prerequisite skips this input and its aliases
   * without reading the operand or duplicating the earlier finding.
   */
  readonly over?: readonly number[];
}
