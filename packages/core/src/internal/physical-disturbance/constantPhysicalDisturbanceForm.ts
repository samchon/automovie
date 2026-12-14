import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/AutoMovieCorePhysicalIcpPlannerTools";

export function constantPhysicalDisturbanceForm(start: number, p: AutoMovieCorePhysicalIcpPlannerTools.IFloor): AutoMovieCorePhysicalDisturbanceForm.IForm[] {
  return [{ kind: "exp", start, q: p, r: { x: 0, z: 0 } }];
}
