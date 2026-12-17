import type { IMotionExecution } from "./IMotionExecution";

/** The compiler cannot prove that changing the original execution is safe. */
export interface IMotionConservative extends IMotionExecution {
  readonly type: "conservative";
  readonly reason: "live-read" | "opaque" | "unknown-dependency" | "order";
}
