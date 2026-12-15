import type { AutoMovieCorePhysicalIcpPlannerCmps } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerCmps";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerCmpsPivots } from "./preparePhysicalIcpPlannerCmpsPivots";

export function preparePhysicalIcpPlannerCmpsExit(
  foot: AutoMovieCorePhysicalIcpPlannerCmps.IFoot,
  parameters: AutoMovieCorePhysicalIcpPlannerCmps.IParameters,
): (
  upcoming: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
) => AutoMovieCorePhysicalIcpPlannerTools.IFloor {
  return preparePhysicalIcpPlannerCmpsPivots(foot, parameters).exit();
}
