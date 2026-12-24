import type { IAutoMovieShotPhysicsAdviceBase } from "./IAutoMovieShotPhysicsAdviceBase";

/**
 * The pending `decision: null` variant of `IAutoMovieShotPhysicsAdvice`.
 *
 * @todo Waits for the engine to balance a body over all its contacts, whatever
 *   their number and slope. Then that condition on forces replaces this type.
 */
export interface IAutoMovieShotPhysicsAdvicePending extends IAutoMovieShotPhysicsAdviceBase {
  /** Not adjudicated yet. */
  decision: null;

  /** Always `null` while pending. */
  selected: null;

  /** Always `null` while pending; no rationale is invented. */
  rationale: null;
}
