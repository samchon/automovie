import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";

export interface IPhysicalDisturbanceFormCenterError {
  b: AutoMovieCorePhysicalIcpPlannerTools.IFloor;
  rate: number;
  gain: number;
}
