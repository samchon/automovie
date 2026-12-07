import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";

export function interpolatePhysicalIcpPlannerTools(a: AutoMovieEnginePhysicalIcpPlannerTools.IFloor, b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor, alpha: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
  return {
    x: (1.0 - alpha) * a.x + alpha * b.x,
    z: (1.0 - alpha) * a.z + alpha * b.z,
  };
}
