import type { IMotionExecution } from "./IMotionExecution";

/** The consumer requires this result or its ordered effect. */
export interface IMotionRetained extends IMotionExecution {
  readonly type: "retained";
  readonly reason: "demand" | "effect" | "guard" | "publication";
}
