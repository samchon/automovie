import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";

export function interpolatePhysicalIcpPlannerTools(
  a: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  b: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  alpha: number,
): AutoMovieCorePhysicalIcpPlannerTools.IFloor {
  return {
    x: (1.0 - alpha) * a.x + alpha * b.x,
    z: (1.0 - alpha) * a.z + alpha * b.z,
  };
}
