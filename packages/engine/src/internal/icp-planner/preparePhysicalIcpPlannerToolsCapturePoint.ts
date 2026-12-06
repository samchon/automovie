import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { interpolatePhysicalIcpPlannerTools } from "./interpolatePhysicalIcpPlannerTools";
import { PHYSICAL_ICP_PLANNER_TOOLS_EPSILON } from "./PHYSICAL_ICP_PLANNER_TOOLS_EPSILON";

export function preparePhysicalIcpPlannerToolsCapturePoint(
  omega: number,
  initial: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  pivot: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
  const dx: number = initial.x - pivot.x;
  const dz: number = initial.z - pivot.z;
  if (Math.hypot(dx, dz) <= PHYSICAL_ICP_PLANNER_TOOLS_EPSILON)
    return (): AutoMovieEnginePhysicalIcpPlannerTools.IState => ({
      position: { ...initial },
      velocity: { x: 0, z: 0 },
    });
  return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState => {
    const growth: number = Math.exp(omega * t);
    const rate: number = omega * growth;
    return {
      position: interpolatePhysicalIcpPlannerTools(pivot, initial, growth),
      velocity: { x: dx * rate, z: dz * rate },
    };
  };
}
