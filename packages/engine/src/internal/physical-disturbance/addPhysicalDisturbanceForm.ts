import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";

export function addPhysicalDisturbanceForm(
  a: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  k: number = 1,
): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
  return { x: a.x + k * b.x, z: a.z + k * b.z };
}
