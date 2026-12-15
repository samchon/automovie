import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { PHYSICAL_ICP_PLANNER_TOOLS_EPSILON } from "./PHYSICAL_ICP_PLANNER_TOOLS_EPSILON";
import { interpolatePhysicalIcpPlannerTools } from "./interpolatePhysicalIcpPlannerTools";

export function preparePhysicalIcpPlannerToolsCapturePoint(
  omega: number,
  initial: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  pivot: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
): (t: number) => AutoMovieCorePhysicalIcpPlannerTools.IState {
  const dx: number = initial.x - pivot.x;
  const dz: number = initial.z - pivot.z;
  if (Math.hypot(dx, dz) <= PHYSICAL_ICP_PLANNER_TOOLS_EPSILON)
    return (): AutoMovieCorePhysicalIcpPlannerTools.IState => ({
      position: { ...initial },
      velocity: { x: 0, z: 0 },
    });
  return (t: number): AutoMovieCorePhysicalIcpPlannerTools.IState => {
    const growth: number = Math.exp(omega * t);
    const rate: number = omega * growth;
    return {
      position: interpolatePhysicalIcpPlannerTools(pivot, initial, growth),
      velocity: { x: dx * rate, z: dz * rate },
    };
  };
}
