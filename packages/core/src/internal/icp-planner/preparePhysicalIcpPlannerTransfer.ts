import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { midPhysicalIcpPlannerToolsFeet } from "./midPhysicalIcpPlannerToolsFeet";
import { preparePhysicalIcpPlannerFrame } from "./preparePhysicalIcpPlannerFrame";
import { preparePhysicalIcpPlannerToolsCubic } from "./preparePhysicalIcpPlannerToolsCubic";
import { preparePhysicalIcpPlannerToolsDetach } from "./preparePhysicalIcpPlannerToolsDetach";

/**
 * Prepare a double-support plan's point and rate.
 *
 * The cubic's ends are carried to where their frames now are (l.80-85).
 */
export function preparePhysicalIcpPlannerTransfer(
  plan: AutoMovieCorePhysicalIcpPlanner.ITransferPlan,
): (
  t: number,
  soles: AutoMovieCorePhysicalIcpPlanner.ISoles,
) => AutoMovieCorePhysicalIcpPlannerTools.IState {
  const initial: ReturnType<typeof preparePhysicalIcpPlannerFrame> = preparePhysicalIcpPlannerFrame(
    plan.initial.frame,
  );
  const final: ReturnType<typeof preparePhysicalIcpPlannerFrame> = preparePhysicalIcpPlannerFrame(
    plan.final.frame,
  );
  return (t, soles) => {
    const middle: AutoMovieCorePhysicalPlanarPolygon.IFrame = midPhysicalIcpPlannerToolsFeet(
      soles.left,
      soles.right,
      plan.fallback,
    );
    const from: AutoMovieCorePhysicalIcpPlannerTools.IState =
      preparePhysicalIcpPlannerToolsDetach(
        initial(soles, middle),
      )(plan.initial.state);
    const to: AutoMovieCorePhysicalIcpPlannerTools.IState =
      preparePhysicalIcpPlannerToolsDetach(
        final(soles, middle),
      )(plan.final.state);
    return preparePhysicalIcpPlannerToolsCubic({
      duration: plan.cubicDuration,
      initial: from.position,
      initialVelocity: from.velocity,
      final: to.position,
      finalVelocity: to.velocity,
    })(t);
  };
}
