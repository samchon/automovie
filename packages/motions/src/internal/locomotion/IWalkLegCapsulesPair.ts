import type { IWalkLegCapsulesReadable } from "./IWalkLegCapsulesReadable";

/**
 * The probes the audit reads between a left and a right segment.
 */
export interface IWalkLegCapsulesPair {
  /**
   * The left segment's probes the audit reads in the right one.
   */
  left: IWalkLegCapsulesReadable | undefined;

  /**
   * The right segment's probes the audit reads in the left one.
   */
  right: IWalkLegCapsulesReadable | undefined;
}
