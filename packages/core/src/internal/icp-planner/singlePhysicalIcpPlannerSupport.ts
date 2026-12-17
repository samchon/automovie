import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";
import { preparePhysicalIcpPlannerSingleSupport } from "./preparePhysicalIcpPlannerSingleSupport";

export function singlePhysicalIcpPlannerSupport(
  input: AutoMovieCorePhysicalIcpPlanner.ISingleSupportInput,
): AutoMovieCorePhysicalIcpPlanner.ISinglePlan {
  return preparePhysicalIcpPlannerSingleSupport(input)(input.footstep);
}
