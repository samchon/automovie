import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";

/** One part of the ICP error, along or across the plan's motion. */
export interface IPhysicalDisturbanceFollowSplitItem {
  /** The error's part. */
  b: AutoMovieCorePhysicalIcpPlannerTools.IFloor;

  /** The part's decay rate, omega times its gain, per second. */
  rate: number;

  /** The part's ICP gain. */
  gain: number;
}
