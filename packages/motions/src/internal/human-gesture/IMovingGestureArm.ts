import type { IAutoMovieMotionHumanHand } from "@automovie/interface";
import { gestureHands } from "../../everyday/internal/gestureHands";
import { prepareGestureHand } from "./prepareGestureHand";

/*
 * One moving hand: its arm at the entry and at rest, its stroke, its
 * prepared writer and its shape.
 */
export interface IMovingGestureArm extends gestureHands.IMovingArm {
  /*
   * The hand's stroke (`prepareGestureHand`).
   */
  stroke: ReturnType<typeof prepareGestureHand>;

  /*
   * The hand's prepared writer (`gestureHands.prepare`).
   */
  hand: ReturnType<typeof gestureHands.prepare>;

  /*
   * The hand's shape.
   */
  shape: IAutoMovieMotionHumanHand.Shape;
}
