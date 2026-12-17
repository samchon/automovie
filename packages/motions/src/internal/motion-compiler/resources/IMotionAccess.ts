import type { IMotionChannelAccess } from "./IMotionChannelAccess";
import type { IMotionInputAccess } from "./IMotionInputAccess";
import type { IMotionResultAccess } from "./IMotionResultAccess";
import type { IMotionSlotAccess } from "./IMotionSlotAccess";

/** One ordered read or write in the scope of an operation. */
export type IMotionAccess =
  | IMotionChannelAccess
  | IMotionInputAccess
  | IMotionSlotAccess
  | IMotionResultAccess;
