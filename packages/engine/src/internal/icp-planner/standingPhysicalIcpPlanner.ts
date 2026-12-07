import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";
import { midPhysicalIcpPlannerToolsFeet } from "./midPhysicalIcpPlannerToolsFeet";
import { transferPhysicalIcpPlanner } from "./transferPhysicalIcpPlanner";

export function standingPhysicalIcpPlanner(input: AutoMovieEnginePhysicalIcpPlanner.IStandingInput): AutoMovieEnginePhysicalIcpPlanner.ITransferPlan {
  const p: AutoMovieEnginePhysicalIcpPlanner.IParameters = {
    ...PHYSICAL_ICP_PLANNER_DEFAULTS,
    ...input.parameters,
  };
  const middle: AutoMovieEnginePhysicalPlanarPolygon.IFrame = midPhysicalIcpPlannerToolsFeet(
    input.soles.left,
    input.soles.right,
    { origin: { x: 0, z: 0 }, forward: { x: 1, z: 0 } },
  );
  return transferPhysicalIcpPlanner(
    p,
    input.soles,
    middle,
    "midFeet",
    input.from,
    input.to,
  );
}
