import { type IWalkFootEnd } from "../walk-foot-contacts/IWalkFootEnd";

/**
 * A foot as reached, with the lift its search found or was given.
 */
export interface IPrepareWalkReachSwingReached extends IWalkFootEnd {
  /**
   * How far the ankle was lifted to clear the floor, metres.
   */
  lift: number;
}
