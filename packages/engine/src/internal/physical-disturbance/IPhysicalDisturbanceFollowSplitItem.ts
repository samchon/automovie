import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";

/** One part of the ICP error, along or across the plan's motion. */
export interface IPhysicalDisturbanceFollowSplitItem {
  /** The error's part. */
  b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

  /** The part's decay rate, omega times its gain, per second. */
  rate: number;

  /** The part's ICP gain. */
  gain: number;
}
