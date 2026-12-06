import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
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
  plan: AutoMovieEnginePhysicalIcpPlanner.ITransferPlan,
): (
  t: number,
  soles: AutoMovieEnginePhysicalIcpPlanner.ISoles,
) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
  const initial: ReturnType<typeof preparePhysicalIcpPlannerFrame> = preparePhysicalIcpPlannerFrame(
    plan.initial.frame,
  );
  const final: ReturnType<typeof preparePhysicalIcpPlannerFrame> = preparePhysicalIcpPlannerFrame(
    plan.final.frame,
  );
  return (t, soles) => {
    const middle: AutoMovieEnginePhysicalPlanarPolygon.IFrame = midPhysicalIcpPlannerToolsFeet(
      soles.left,
      soles.right,
      plan.fallback,
    );
    const from: AutoMovieEnginePhysicalIcpPlannerTools.IState =
      preparePhysicalIcpPlannerToolsDetach(
        initial(soles, middle),
      )(plan.initial.state);
    const to: AutoMovieEnginePhysicalIcpPlannerTools.IState =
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
