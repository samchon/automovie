import type { IMotionKeyBoundary } from "./IMotionKeyBoundary";
import type { IMotionKeyHold } from "./IMotionKeyHold";
import type { IMotionKeyInterior } from "./IMotionKeyInterior";

export type IMotionKeyLocation =
  | IMotionKeyHold
  | IMotionKeyBoundary
  | IMotionKeyInterior;
