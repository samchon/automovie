import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";

export function constantPhysicalDisturbanceForm(
  start: number,
  p: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
): AutoMovieCorePhysicalDisturbanceForm.IForm[] {
  return [{ kind: "exp", start, q: p, r: { x: 0, z: 0 } }];
}
