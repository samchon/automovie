import type { IBalanced as IHumanPhysicsBalanced } from "./IBalanced";
import type { ILaw as IHumanPhysicsLaw } from "./ILaw";
import type { Shift as HumanPhysicsShift } from "./Shift";
import { shift as humanPhysicsShift } from "../human-physics-2/shift";
import { unsupported as humanPhysicsUnsupported } from "./unsupported";

/**
 * Admit absent and zero-weight requests on a planner whose contact
 * constraints own all movable parts.
 */
export function fixed(params: IHumanPhysicsBalanced, reason: string, law?: IHumanPhysicsLaw): void {
  const request: HumanPhysicsShift = humanPhysicsShift(params, law);
  if (request !== null && request.weight > 0) humanPhysicsUnsupported(request.by, reason);
}
