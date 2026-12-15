import type { IAutoMovieCollisionResponse } from "../../physics/IAutoMovieCollisionResponse";
import type { IAutoMovieShotPhysicsAdviceBase } from "./IAutoMovieShotPhysicsAdviceBase";

/** The `decision: "accepted"` variant of `IAutoMovieShotPhysicsAdvice`. */
export interface IAutoMovieShotPhysicsAdviceAccepted extends IAutoMovieShotPhysicsAdviceBase {
  /** The proposal is selected unchanged. */
  decision: "accepted";

  /** Equal to `proposal` by value, regardless of key order. */
  selected: IAutoMovieCollisionResponse;

  /** Non-blank author reason for accepting the suggestion. */
  rationale: string;
}
