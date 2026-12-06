import type { AutoMovieEnginePhysicalIcpPlannerCmps } from "../../physics/AutoMovieEnginePhysicalIcpPlannerCmps";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerCmpsPivots } from "./preparePhysicalIcpPlannerCmpsPivots";

export function preparePhysicalIcpPlannerCmpsExit(
  foot: AutoMovieEnginePhysicalIcpPlannerCmps.IFoot,
  parameters: AutoMovieEnginePhysicalIcpPlannerCmps.IParameters,
): (
  upcoming: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
  return preparePhysicalIcpPlannerCmpsPivots(foot, parameters).exit();
}
