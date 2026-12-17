import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";
import { midPhysicalIcpPlannerToolsFeet } from "./midPhysicalIcpPlannerToolsFeet";
import { transferPhysicalIcpPlanner } from "./transferPhysicalIcpPlanner";

export function standingPhysicalIcpPlanner(
  input: AutoMovieCorePhysicalIcpPlanner.IStandingInput,
): AutoMovieCorePhysicalIcpPlanner.ITransferPlan {
  const p: AutoMovieCorePhysicalIcpPlanner.IParameters = {
    ...PHYSICAL_ICP_PLANNER_DEFAULTS,
    ...input.parameters,
  };
  const middle: AutoMovieCorePhysicalPlanarPolygon.IFrame = midPhysicalIcpPlannerToolsFeet(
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
