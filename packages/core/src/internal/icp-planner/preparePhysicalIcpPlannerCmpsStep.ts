import type { AutoMovieCorePhysicalIcpPlannerCmps } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerCmps";
import { preparePhysicalIcpPlannerCmpsPivots } from "./preparePhysicalIcpPlannerCmpsPivots";

export function preparePhysicalIcpPlannerCmpsStep(
  foot: AutoMovieCorePhysicalIcpPlannerCmps.IFoot,
  parameters: AutoMovieCorePhysicalIcpPlannerCmps.IParameters,
): AutoMovieCorePhysicalIcpPlannerCmps.IPreparedStep {
  const pivots = preparePhysicalIcpPlannerCmpsPivots(foot, parameters);
  return { entry: pivots.entry(), exit: pivots.exit() };
}
