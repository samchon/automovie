import type { AutoMovieEnginePhysicalIcpPlannerCmps } from "../../physics/AutoMovieEnginePhysicalIcpPlannerCmps";
import { preparePhysicalIcpPlannerCmpsPivots } from "./preparePhysicalIcpPlannerCmpsPivots";

export function preparePhysicalIcpPlannerCmpsStep(foot: AutoMovieEnginePhysicalIcpPlannerCmps.IFoot, parameters: AutoMovieEnginePhysicalIcpPlannerCmps.IParameters): AutoMovieEnginePhysicalIcpPlannerCmps.IPreparedStep {
  const pivots = preparePhysicalIcpPlannerCmpsPivots(foot, parameters);
  return { entry: pivots.entry(), exit: pivots.exit() };
}
