import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/AutoMovieCorePhysicalIcpPlanner";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/AutoMovieCorePhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerSegmentsCompute } from "./preparePhysicalIcpPlannerSegmentsCompute";

/** Prepare a single-support plan's point and rate, riding on its sole. */
export function preparePhysicalIcpPlannerSingle(
  plan: AutoMovieCorePhysicalIcpPlanner.ISinglePlan,
): (
  t: number,
  soles: AutoMovieCorePhysicalIcpPlanner.ISoles,
) => AutoMovieCorePhysicalIcpPlannerTools.IState {
  const compute: ReturnType<
    typeof preparePhysicalIcpPlannerSegmentsCompute
  > = preparePhysicalIcpPlannerSegmentsCompute(plan.segments);
  return plan.side === "left"
    ? (t, soles) => compute(t, soles.left)
    : (t, soles) => compute(t, soles.right);
}
