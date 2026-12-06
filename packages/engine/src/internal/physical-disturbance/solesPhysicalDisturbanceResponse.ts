import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";

export function solesPhysicalDisturbanceResponse(
  scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
): AutoMovieEnginePhysicalIcpPlanner.ISoles {
  return {
    left: scope.pair!.left.frame,
    right: scope.pair!.right.frame,
  };
}
