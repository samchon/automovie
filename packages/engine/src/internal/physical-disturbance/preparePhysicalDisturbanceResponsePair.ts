import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "../icp-planner/PHYSICAL_ICP_PLANNER_DEFAULTS";
import { preparePhysicalIcpPlannerCmpsBetween } from "../icp-planner/preparePhysicalIcpPlannerCmpsBetween";

export function preparePhysicalDisturbanceResponsePair(
  left: AutoMovieEnginePhysicalDisturbanceForm.Foot,
  right: AutoMovieEnginePhysicalDisturbanceForm.Foot,
): AutoMovieEnginePhysicalDisturbanceResponse.IResponsePair {
  const position = preparePhysicalIcpPlannerCmpsBetween(
    right,
    PHYSICAL_ICP_PLANNER_DEFAULTS,
  )(left);
  return { left, right, target: { position, velocity: { x: 0, z: 0 } } };
}
