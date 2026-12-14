import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/AutoMovieCorePhysicalDisturbanceResponse";
import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/AutoMovieCorePhysicalIcpPlanner";

export function solesPhysicalDisturbanceResponse(
  scope: AutoMovieCorePhysicalDisturbanceResponse.IResponse,
): AutoMovieCorePhysicalIcpPlanner.ISoles {
  return {
    left: scope.pair!.left.frame,
    right: scope.pair!.right.frame,
  };
}
