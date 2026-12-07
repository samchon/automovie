import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";

export interface IPhysicalDisturbanceFormCenterError {
  b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  rate: number;
  gain: number;
}
