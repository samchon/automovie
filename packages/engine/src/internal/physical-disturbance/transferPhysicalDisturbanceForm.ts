import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { midPhysicalIcpPlannerToolsFeet } from "../icp-planner/midPhysicalIcpPlannerToolsFeet";
import { preparePhysicalIcpPlannerToolsDetach } from "../icp-planner/preparePhysicalIcpPlannerToolsDetach";
import { attachedPhysicalDisturbanceForm } from "./attachedPhysicalDisturbanceForm";
import { cubicPhysicalDisturbanceForm } from "./cubicPhysicalDisturbanceForm";

export function transferPhysicalDisturbanceForm(
  start: number,
  plan: AutoMovieEnginePhysicalIcpPlanner.ITransferPlan,
  soles: AutoMovieEnginePhysicalIcpPlanner.ISoles,
): AutoMovieEnginePhysicalDisturbanceForm.IReference {
  const middle: AutoMovieEnginePhysicalPlanarPolygon.IFrame = midPhysicalIcpPlannerToolsFeet(
    soles.left,
    soles.right,
    plan.fallback,
  );
  return cubicPhysicalDisturbanceForm(
    start,
    plan.cubicDuration,
    preparePhysicalIcpPlannerToolsDetach(
      attachedPhysicalDisturbanceForm(plan.initial.frame, middle, soles),
    )(plan.initial.state),
    preparePhysicalIcpPlannerToolsDetach(
      attachedPhysicalDisturbanceForm(plan.final.frame, middle, soles),
    )(plan.final.state),
  );
}
