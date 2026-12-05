import type { IGuardSite as IMartialArtStanceFormsGuardSite } from "./IGuardSite";

/**
 * The lead and rear hands' sites of one held guard.
 */
export interface IGuard {
  /**
   * The leading side's hand.
   */
  lead: IMartialArtStanceFormsGuardSite;

  /**
   * The rear side's hand.
   */
  rear: IMartialArtStanceFormsGuardSite;
}
