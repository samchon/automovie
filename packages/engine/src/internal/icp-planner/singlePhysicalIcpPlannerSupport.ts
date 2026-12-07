import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import { preparePhysicalIcpPlannerSingleSupport } from "./preparePhysicalIcpPlannerSingleSupport";

export function singlePhysicalIcpPlannerSupport(input: AutoMovieEnginePhysicalIcpPlanner.ISingleSupportInput): AutoMovieEnginePhysicalIcpPlanner.ISinglePlan {
  return preparePhysicalIcpPlannerSingleSupport(input)(input.footstep);
}
