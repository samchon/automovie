import type { IMotionClearanceRefusal } from "./IMotionClearanceRefusal";
import type { IMotionCoupledRefusal } from "./IMotionCoupledRefusal";
import type { IMotionDurationRefusal } from "./IMotionDurationRefusal";
import type { IMotionFixedRefusal } from "./IMotionFixedRefusal";
import type { IMotionLoopRefusal } from "./IMotionLoopRefusal";
import type { IMotionPathRefusal } from "./IMotionPathRefusal";
import type { IMotionRangeRefusal } from "./IMotionRangeRefusal";
import type { IMotionReachRefusal } from "./IMotionReachRefusal";
import type { IMotionSupportRefusal } from "./IMotionSupportRefusal";
import type { IMotionUncertainRefusal } from "./IMotionUncertainRefusal";

/** Why a service or the order refuses a term. */
export type IMotionRefusal =
  | IMotionReachRefusal
  | IMotionRangeRefusal
  | IMotionSupportRefusal
  | IMotionClearanceRefusal
  | IMotionUncertainRefusal
  | IMotionDurationRefusal
  | IMotionPathRefusal
  | IMotionCoupledRefusal
  | IMotionFixedRefusal
  | IMotionLoopRefusal;
