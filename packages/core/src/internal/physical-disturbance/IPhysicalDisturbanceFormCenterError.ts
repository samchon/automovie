import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/AutoMovieCorePhysicalIcpPlannerTools";

export interface IPhysicalDisturbanceFormCenterError {
  b: AutoMovieCorePhysicalIcpPlannerTools.IFloor;
  rate: number;
  gain: number;
}
