import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/AutoMovieCorePhysicalDisturbanceResponse";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/AutoMovieCorePhysicalIcpPlannerTools";

export function targetPhysicalDisturbanceResponse(scope: AutoMovieCorePhysicalDisturbanceResponse.IResponse): AutoMovieCorePhysicalIcpPlannerTools.IState {
  return scope.pair?.target ?? scope.authored;
}
