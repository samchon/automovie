import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";

export function addPhysicalDisturbanceForm(
  a: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  b: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  k: number = 1,
): AutoMovieCorePhysicalIcpPlannerTools.IFloor {
  return { x: a.x + k * b.x, z: a.z + k * b.z };
}
