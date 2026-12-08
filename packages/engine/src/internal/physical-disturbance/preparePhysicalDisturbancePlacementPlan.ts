import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerSingleSupport } from "../icp-planner/preparePhysicalIcpPlannerSingleSupport";

export function preparePhysicalDisturbancePlacementPlan(
  scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  support: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
): (
  target: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  duration: number,
) => AutoMovieEnginePhysicalIcpPlanner.ISinglePlan {
  const plan = preparePhysicalIcpPlannerSingleSupport({
    support,
    omega: scope.omega,
  });
  return (
    target: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    duration: number,
  ): AutoMovieEnginePhysicalIcpPlanner.ISinglePlan => {
    const landing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot =
      {
        ...swing,
        frame: { origin: target, forward: swing.frame.forward },
      };
    return plan(landing, duration);
  };
}
