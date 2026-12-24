import type { IPlanePoint } from "./IPlanePoint";

/** Where a chain begins at one second, seen from the ground that its end stands on. */
export interface IReachSpot extends IPlanePoint {
  /** Metres from the plane in which the end stands to the begin of the chain. */
  readonly height: number;

  /** Whether the greatest reach is tested at this second. The least one always is. */
  readonly far: boolean;
}
