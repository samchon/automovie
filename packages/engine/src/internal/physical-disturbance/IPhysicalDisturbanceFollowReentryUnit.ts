import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";

/** One unit direction of the re-entry gain operator. */
export interface IPhysicalDisturbanceFollowReentryUnit {
  /** The part's unit direction. */
  u: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

  /** One plus the part's gain. */
  k: number;
}
