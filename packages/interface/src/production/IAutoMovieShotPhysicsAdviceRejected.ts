import type { IAutoMovieShotPhysicsAdviceBase } from "./IAutoMovieShotPhysicsAdviceBase";

/** The `decision: "rejected"` variant of `IAutoMovieShotPhysicsAdvice`. */
export interface IAutoMovieShotPhysicsAdviceRejected extends IAutoMovieShotPhysicsAdviceBase {
  /** The suggestion is deliberately rejected. */
  decision: "rejected";

  /** Always `null`: rejection selects no collision response. */
  selected: null;

  /** Non-blank author reason for rejecting the suggestion. */
  rationale: string;
}
