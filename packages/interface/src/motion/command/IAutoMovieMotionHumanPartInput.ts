import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";

/**
 * A live operand to resolve when the enclosing action reaches this part.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartInput {
  /** Obtain the operation from the binding. */
  readonly type: "input";

  /** Expected category of the bound operation. */
  readonly operation: IAutoMovieMotionHumanOperand["type"];

  /** Literal operand name in this binding. A missing or wrong operation refuses. */
  readonly name: string;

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
   * succeeds and before creating a layer.
   */
  readonly skipEmpty?: true;

  /**
   * Require all listed earlier outcomes to succeed before resolving any
   * layer or live operand. This guard leaves the context unchanged.
   */
  readonly requires?: readonly string[];

  /**
   * Earlier part slots to layer beneath this operation, in application order.
   *
   * Omission keeps the enclosing context. An empty list creates a fresh layer.
   * A refused or suppressed prerequisite skips this input and its aliases
   * without reading the operand or duplicating the earlier finding.
   */
  readonly over?: readonly string[];
}
