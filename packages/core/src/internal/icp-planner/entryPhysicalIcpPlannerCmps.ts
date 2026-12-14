import type { AutoMovieCorePhysicalIcpPlannerCmps } from "../../physics/AutoMovieCorePhysicalIcpPlannerCmps";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/AutoMovieCorePhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerCmpsPivots } from "./preparePhysicalIcpPlannerCmpsPivots";

export function entryPhysicalIcpPlannerCmps(foot: AutoMovieCorePhysicalIcpPlannerCmps.IFoot, parameters: AutoMovieCorePhysicalIcpPlannerCmps.IParameters): AutoMovieCorePhysicalIcpPlannerTools.IFloor {
  return preparePhysicalIcpPlannerCmpsPivots(foot, parameters).entry();
}
