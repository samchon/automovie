import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";

/** A planted foot ranked by its distance from the capture point. */
export interface IPhysicalDisturbanceResponseChooseRankedItem {
  /** The planted foot. */
  foot: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

  /** The foot's place among the planted feet. */
  index: number;

  /** The capture point's floor distance from the foot's centre, metres. */
  distance: number;
}
