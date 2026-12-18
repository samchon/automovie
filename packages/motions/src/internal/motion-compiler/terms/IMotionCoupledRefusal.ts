import type { IMotionRefusalBase } from "./IMotionRefusalBase";
import type { IMotionViolation } from "./IMotionViolation";

/** Terms solved together are still violated where the solver stopped. */
export interface IMotionCoupledRefusal extends IMotionRefusalBase {
  /** Discriminator. */
  readonly type: "coupled";

  /** Every violated term with its amount. */
  readonly violations: readonly IMotionViolation[];
}
