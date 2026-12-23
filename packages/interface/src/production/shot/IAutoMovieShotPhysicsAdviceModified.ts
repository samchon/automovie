import type { IAutoMovieCollisionResponse } from "../../physics/IAutoMovieCollisionResponse";
import type { IAutoMovieShotPhysicsAdviceBase } from "./IAutoMovieShotPhysicsAdviceBase";

/**
 * The `decision: "modified"` variant of `IAutoMovieShotPhysicsAdvice`.
 *
 * @todo Waits for the engine to balance a body over all its contacts, whatever
 *   their number and slope. Then that condition on forces replaces this type.
 */
export interface IAutoMovieShotPhysicsAdviceModified extends IAutoMovieShotPhysicsAdviceBase {
  /** An authored replacement is selected. */
  decision: "modified";

  /** The replacement response; must differ from `proposal` by value. */
  selected: IAutoMovieCollisionResponse;

  /** Non-blank author reason for changing the suggestion. */
  rationale: string;
}
