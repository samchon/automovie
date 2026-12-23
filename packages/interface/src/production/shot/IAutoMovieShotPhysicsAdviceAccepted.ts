import type { IAutoMovieCollisionResponse } from "../../physics/IAutoMovieCollisionResponse";
import type { IAutoMovieShotPhysicsAdviceBase } from "./IAutoMovieShotPhysicsAdviceBase";

/**
 * The `decision: "accepted"` variant of `IAutoMovieShotPhysicsAdvice`.
 *
 * @todo Waits for the engine to balance a body over all its contacts, whatever
 *   their number and slope. Then that condition on forces replaces this type.
 */
export interface IAutoMovieShotPhysicsAdviceAccepted extends IAutoMovieShotPhysicsAdviceBase {
  /** The proposal is selected unchanged. */
  decision: "accepted";

  /** Equal to `proposal` by value, regardless of key order. */
  selected: IAutoMovieCollisionResponse;

  /** Non-blank author reason for accepting the suggestion. */
  rationale: string;
}
