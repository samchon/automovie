import type { AutoMovieCorePhysicalIcpPlannerCmps } from "../../physics/AutoMovieCorePhysicalIcpPlannerCmps";
import { preparePhysicalIcpPlannerCmpsPivots } from "./preparePhysicalIcpPlannerCmpsPivots";

export function preparePhysicalIcpPlannerCmpsStep(foot: AutoMovieCorePhysicalIcpPlannerCmps.IFoot, parameters: AutoMovieCorePhysicalIcpPlannerCmps.IParameters): AutoMovieCorePhysicalIcpPlannerCmps.IPreparedStep {
  const pivots = preparePhysicalIcpPlannerCmpsPivots(foot, parameters);
  return { entry: pivots.entry(), exit: pivots.exit() };
}
