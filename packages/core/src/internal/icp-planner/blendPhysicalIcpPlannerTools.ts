import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { interpolatePhysicalIcpPlannerTools } from "./interpolatePhysicalIcpPlannerTools";

export function blendPhysicalIcpPlannerTools(
  a: AutoMovieCorePhysicalIcpPlannerTools.IState,
  b: AutoMovieCorePhysicalIcpPlannerTools.IState,
  ratio: number,
): AutoMovieCorePhysicalIcpPlannerTools.IState {
  return {
    position: interpolatePhysicalIcpPlannerTools(a.position, b.position, ratio),
    velocity: interpolatePhysicalIcpPlannerTools(a.velocity, b.velocity, ratio),
  };
}
