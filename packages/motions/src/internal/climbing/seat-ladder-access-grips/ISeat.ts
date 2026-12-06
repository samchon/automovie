import type { prepareHangHands } from "../../locomotion/prepareHangHands";
import type { ILadderAccessGrip } from "../ILadderAccessGrip";

/**
 * A grip with its window and easing in plan seconds.
 */
export interface ISeat {
  /**
   * The prepared grip writer of this hand for this rung.
   */
  target: ReturnType<ReturnType<ReturnType<typeof prepareHangHands>>>;

  /**
   * The grip.
   */
  grip: ILadderAccessGrip;

  /**
   * Its window's start, seconds.
   */
  start: number;

  /**
   * Its window's end, seconds.
   */
  end: number;

  /**
   * The easing onto it before the start, seconds.
   */
  prepare: number;

  /**
   * The easing off it after the end, seconds.
   */
  leave: number;

  /**
   * The route's wrist position, wrist rotation and elbow position over the
   * easing onto the grip (`hand`).
   */
  onto: (t: number) => number[];

  /**
   * The same over the easing off it.
   */
  off: (t: number) => number[];
}
