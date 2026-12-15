import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceResponse";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "../icp-planner/PHYSICAL_ICP_PLANNER_DEFAULTS";
import { preparePhysicalIcpPlannerCmpsBetween } from "../icp-planner/preparePhysicalIcpPlannerCmpsBetween";

export function preparePhysicalDisturbanceResponsePair(
  left: AutoMovieCorePhysicalDisturbanceForm.Foot,
  right: AutoMovieCorePhysicalDisturbanceForm.Foot,
): AutoMovieCorePhysicalDisturbanceResponse.IResponsePair {
  const position = preparePhysicalIcpPlannerCmpsBetween(
    right,
    PHYSICAL_ICP_PLANNER_DEFAULTS,
  )(left);
  return { left, right, target: { position, velocity: { x: 0, z: 0 } } };
}
