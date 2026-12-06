import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePhysicalIcpPlannerToolsAttach } from "./preparePhysicalIcpPlannerToolsAttach";

/**
 * Build a double-support plan over the final transfer (l.611-620).
 *
 * The cubic runs between two capture points and rates
 * (`ICPPlannerTrajectoryGenerator` l.39-105), its start attached once to the
 * given frame and its end to the mid-feet frame (`setInitialConditions` and
 * `setFinalConditions` l.44-64). The first mid-feet frame uses an identity
 * rotation, the fallback's world-forward axis.
 */
export function transferPhysicalIcpPlanner(
  p: AutoMovieEnginePhysicalIcpPlanner.IParameters,
  soles: AutoMovieEnginePhysicalIcpPlanner.ISoles,
  middle: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
  initial: AutoMovieEnginePhysicalIcpPlanner.IAttachment,
  from: AutoMovieEnginePhysicalIcpPlannerTools.IState,
  to: AutoMovieEnginePhysicalIcpPlannerTools.IState,
): AutoMovieEnginePhysicalIcpPlanner.ITransferPlan {
  const frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame =
    initial === "midFeet"
      ? middle
      : initial === "left"
        ? soles.left
        : soles.right;
  return {
    kind: "transfer",
    duration: p.finalTransfer,
    decay: p.velocityDecay,
    cubicDuration: p.finalTransfer,
    initial: {
      frame: initial,
      state: preparePhysicalIcpPlannerToolsAttach(frame)(from),
    },
    final: {
      frame: "midFeet",
      state: preparePhysicalIcpPlannerToolsAttach(middle)(to),
    },
    fallback: middle,
  };
}
