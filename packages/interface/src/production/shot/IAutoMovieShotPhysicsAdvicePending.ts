import type { IAutoMovieShotPhysicsAdviceBase } from "./IAutoMovieShotPhysicsAdviceBase";

/** The pending `decision: null` variant of `IAutoMovieShotPhysicsAdvice`. */
export interface IAutoMovieShotPhysicsAdvicePending extends IAutoMovieShotPhysicsAdviceBase {
  /** Not adjudicated yet. */
  decision: null;

  /** Always `null` while pending. */
  selected: null;

  /** Always `null` while pending; no rationale is invented. */
  rationale: null;
}
