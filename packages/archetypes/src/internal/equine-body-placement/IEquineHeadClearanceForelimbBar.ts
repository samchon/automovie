import type { IEquineHeadClearanceBar } from "./IEquineHeadClearanceBar";

/** A forelimb bar with its bearing bound, which includes the contact allowance. */
export interface IEquineHeadClearanceForelimbBar extends IEquineHeadClearanceBar {
  /** The bar's radius plus the bearing allowance, metres. */
  bearingRadius: number;
}
