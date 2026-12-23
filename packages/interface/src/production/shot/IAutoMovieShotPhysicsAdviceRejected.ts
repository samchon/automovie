import type { IAutoMovieShotPhysicsAdviceBase } from "./IAutoMovieShotPhysicsAdviceBase";

/**
 * The `decision: "rejected"` variant of `IAutoMovieShotPhysicsAdvice`.
 *
 * @todo Waits for the engine to balance a body over all its contacts, whatever
 *   their number and slope. Then that condition on forces replaces this type.
 */
export interface IAutoMovieShotPhysicsAdviceRejected extends IAutoMovieShotPhysicsAdviceBase {
  /** The suggestion is deliberately rejected. */
  decision: "rejected";

  /** Always `null`: rejection selects no collision response. */
  selected: null;

  /** Non-blank author reason for rejecting the suggestion. */
  rationale: string;
}
