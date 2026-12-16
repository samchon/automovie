import type { IMotionExecution } from "./IMotionExecution";

/** One preparation attempt or one invocation of a published time reader. */
export interface IMotionCounter extends IMotionExecution {
  readonly type: "counter";
  readonly work: "prepare" | "sample";
}
