import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";

export function scaledPhysicalDisturbanceForm(p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor, k: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
  return { x: p.x * k, z: p.z * k };
}
