import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";

export function targetPhysicalDisturbanceResponse(scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse): AutoMovieEnginePhysicalIcpPlannerTools.IState {
  return scope.pair?.target ?? scope.authored;
}
