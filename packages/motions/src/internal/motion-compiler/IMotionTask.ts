import type { IMotionTaskResult } from "./IMotionTaskResult";

/** A suspended scope yields its next requested child to the iterative dispatcher. */
export type IMotionTask = Generator<IMotionTask, IMotionTaskResult, IMotionTaskResult>;
