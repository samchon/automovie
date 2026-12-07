import type { HangBracedLimb } from "./HangBracedLimb";
import type { IHangBracedHold } from "./IHangBracedHold";

/**
 * One braced stance: its instant and each limb's hold.
 */
export interface IHangBracedStance {
  /**
   * The second since the action's start the stance is reached.
   */
  time: number;

  /**
   * Each limb's hold.
   */
  holds: Readonly<Record<HangBracedLimb, IHangBracedHold>>;
}
