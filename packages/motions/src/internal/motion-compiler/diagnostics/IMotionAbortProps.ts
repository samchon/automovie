import type { IMotionFinding } from "./IMotionFinding";

/** Facts still carried by an unwinding private preparation stage. */
export interface IMotionAbortProps extends IMotionFinding {
  /** Whether this stage cannot construct a playable performance. */
  structural?: boolean;
}
