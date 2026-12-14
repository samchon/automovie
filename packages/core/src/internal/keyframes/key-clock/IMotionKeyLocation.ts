import type { IMotionKeyBoundary } from "./IMotionKeyBoundary";
import type { IMotionKeyHold } from "./IMotionKeyHold";
import type { IMotionKeyInterior } from "./IMotionKeyInterior";

/** Where a time lies among the keys. */
export type IMotionKeyLocation =
  | IMotionKeyHold
  | IMotionKeyBoundary
  | IMotionKeyInterior;
