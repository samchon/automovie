import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";
import { midPhysicalIcpPlannerToolsFeet } from "../icp-planner/midPhysicalIcpPlannerToolsFeet";
import { preparePhysicalIcpPlannerToolsDetach } from "../icp-planner/preparePhysicalIcpPlannerToolsDetach";
import { attachedPhysicalDisturbanceForm } from "./attachedPhysicalDisturbanceForm";
import { cubicPhysicalDisturbanceForm } from "./cubicPhysicalDisturbanceForm";

export function transferPhysicalDisturbanceForm(
  start: number,
  plan: AutoMovieCorePhysicalIcpPlanner.ITransferPlan,
  soles: AutoMovieCorePhysicalIcpPlanner.ISoles,
): AutoMovieCorePhysicalDisturbanceForm.IReference {
  const middle: AutoMovieCorePhysicalPlanarPolygon.IFrame = midPhysicalIcpPlannerToolsFeet(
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
