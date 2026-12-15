import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";

/** One unit direction of the re-entry gain operator. */
export interface IPhysicalDisturbanceFollowReentryUnit {
  /** The part's unit direction. */
  u: AutoMovieCorePhysicalIcpPlannerTools.IFloor;

  /** One plus the part's gain. */
  k: number;
}
