import type { IAutoMovieShotPhysicsAdviceAccepted } from "./IAutoMovieShotPhysicsAdviceAccepted";
import type { IAutoMovieShotPhysicsAdviceModified } from "./IAutoMovieShotPhysicsAdviceModified";
import type { IAutoMovieShotPhysicsAdvicePending } from "./IAutoMovieShotPhysicsAdvicePending";
import type { IAutoMovieShotPhysicsAdviceRejected } from "./IAutoMovieShotPhysicsAdviceRejected";

/**
 * One suggested collision response and the author's decision about it, carried
 * as data.
 *
 * A collision response from `suggestCollisionResponse` is advice, not an
 * imposed result: the engine never applies `proposal` by implication. Shot code
 * or a host analysis pass supplies the list through
 * `IAutoMovieCoreShotRuntime.advice`; the author may keep an item pending,
 * accept it, replace it with a modified response, or reject it with a
 * rationale. `compileDefinedShot` refuses an inconsistent item and copies the
 * list onto the compiled result, so the decision stays visible beside the
 * build.
 *
 * @todo Waits for the engine to balance a body over all its contacts, whatever
 *   their number and slope. Then that condition on forces replaces this type.
 */
export type IAutoMovieShotPhysicsAdvice =
  | IAutoMovieShotPhysicsAdvicePending
  | IAutoMovieShotPhysicsAdviceAccepted
  | IAutoMovieShotPhysicsAdviceModified
  | IAutoMovieShotPhysicsAdviceRejected;
