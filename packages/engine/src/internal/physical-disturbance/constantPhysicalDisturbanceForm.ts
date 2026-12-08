import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";

export function constantPhysicalDisturbanceForm(start: number, p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor): AutoMovieEnginePhysicalDisturbanceForm.IForm[] {
  return [{ kind: "exp", start, q: p, r: { x: 0, z: 0 } }];
}
