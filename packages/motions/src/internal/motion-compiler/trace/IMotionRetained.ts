import type { IMotionExecution } from "./IMotionExecution";
import type { MotionSettlementCause } from "./MotionSettlementCause";

/** The consumer requires this result or its ordered effect. */
export interface IMotionRetained extends IMotionExecution {
  readonly type: "retained";
  readonly reason: "demand" | "effect" | "guard" | "publication";
  /** The first failed reuse guard on a traced settlement. */
  readonly settlementCause?: MotionSettlementCause;
}
