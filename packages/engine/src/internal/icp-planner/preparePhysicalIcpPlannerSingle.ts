import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerSegmentsCompute } from "./preparePhysicalIcpPlannerSegmentsCompute";

/** Prepare a single-support plan's point and rate, riding on its sole. */
export function preparePhysicalIcpPlannerSingle(
  plan: AutoMovieEnginePhysicalIcpPlanner.ISinglePlan,
): (
  t: number,
  soles: AutoMovieEnginePhysicalIcpPlanner.ISoles,
) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
  const compute: ReturnType<
    typeof preparePhysicalIcpPlannerSegmentsCompute
  > = preparePhysicalIcpPlannerSegmentsCompute(plan.segments);
  return plan.side === "left"
    ? (t, soles) => compute(t, soles.left)
    : (t, soles) => compute(t, soles.right);
}
