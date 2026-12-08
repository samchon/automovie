import type { AutoMovieEnginePhysicalIcpPlannerCmps } from "../../physics/AutoMovieEnginePhysicalIcpPlannerCmps";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerCmpsPivots } from "./preparePhysicalIcpPlannerCmpsPivots";

export function entryPhysicalIcpPlannerCmps(foot: AutoMovieEnginePhysicalIcpPlannerCmps.IFoot, parameters: AutoMovieEnginePhysicalIcpPlannerCmps.IParameters): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
  return preparePhysicalIcpPlannerCmpsPivots(foot, parameters).entry();
}
