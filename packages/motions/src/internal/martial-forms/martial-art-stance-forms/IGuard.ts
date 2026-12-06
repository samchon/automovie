import type { IGuardSite } from "./IGuardSite";

/**
 * The lead and rear hands' sites of one held guard.
 */
export interface IGuard {
  /**
   * The leading side's hand.
   */
  lead: IGuardSite;

  /**
   * The rear side's hand.
   */
  rear: IGuardSite;
}
