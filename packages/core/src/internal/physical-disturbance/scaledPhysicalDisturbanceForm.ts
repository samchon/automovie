import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/AutoMovieCorePhysicalIcpPlannerTools";

export function scaledPhysicalDisturbanceForm(p: AutoMovieCorePhysicalIcpPlannerTools.IFloor, k: number): AutoMovieCorePhysicalIcpPlannerTools.IFloor {
  return { x: p.x * k, z: p.z * k };
}
