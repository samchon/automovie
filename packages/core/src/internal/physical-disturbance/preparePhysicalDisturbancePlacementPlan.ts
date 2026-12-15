import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceResponse";
import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerSingleSupport } from "../icp-planner/preparePhysicalIcpPlannerSingleSupport";

export function preparePhysicalDisturbancePlacementPlan(
  scope: AutoMovieCorePhysicalDisturbanceResponse.IResponse,
  support: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  swing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
): (
  target: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  duration: number,
) => AutoMovieCorePhysicalIcpPlanner.ISinglePlan {
  const plan = preparePhysicalIcpPlannerSingleSupport({
    support,
    omega: scope.omega,
  });
  return (
    target: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
    duration: number,
  ): AutoMovieCorePhysicalIcpPlanner.ISinglePlan => {
    const landing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot =
      {
        ...swing,
        frame: { origin: target, forward: swing.frame.forward },
      };
    return plan(landing, duration);
  };
}
