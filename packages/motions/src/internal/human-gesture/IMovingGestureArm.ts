import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IMovingArm as IGestureHandsMovingArm } from "../gesture-vocabulary/phrases/gesture-hands/IMovingArm";
import { prepare as gestureHandsPrepare } from "../gesture-vocabulary/phrases/gesture-hands/prepare";
import { prepareGestureHand } from "./prepareGestureHand";

/**
 * One moving hand: its arm at the entry and at rest, its stroke, its
 * prepared writer and its shape.
 */
export interface IMovingGestureArm extends IGestureHandsMovingArm {
  /**
   * The hand's stroke (`prepareGestureHand`).
   */
  stroke: ReturnType<typeof prepareGestureHand>;

  /**
   * The hand's prepared writer (`gestureHands.prepare`).
   */
  hand: ReturnType<typeof gestureHandsPrepare>;

  /**
   * The hand's shape.
   */
  shape: IAutoMovieMotionHumanHand.Shape;
}
