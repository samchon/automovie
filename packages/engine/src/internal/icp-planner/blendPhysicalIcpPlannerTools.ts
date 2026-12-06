import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { interpolatePhysicalIcpPlannerTools } from "./interpolatePhysicalIcpPlannerTools";

export function blendPhysicalIcpPlannerTools(a: AutoMovieEnginePhysicalIcpPlannerTools.IState, b: AutoMovieEnginePhysicalIcpPlannerTools.IState, ratio: number): AutoMovieEnginePhysicalIcpPlannerTools.IState {
  return {
    position: interpolatePhysicalIcpPlannerTools(a.position, b.position, ratio),
    velocity: interpolatePhysicalIcpPlannerTools(a.velocity, b.velocity, ratio),
  };
}
