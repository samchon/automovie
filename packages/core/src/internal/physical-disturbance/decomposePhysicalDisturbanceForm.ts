import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { PHYSICAL_ICP_CONTROLLER_ZULU } from "../icp-controller/PHYSICAL_ICP_CONTROLLER_ZULU";
import { PHYSICAL_ICP_PLANNER_TOOLS_EPSILON } from "../icp-planner/PHYSICAL_ICP_PLANNER_TOOLS_EPSILON";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { scaledPhysicalDisturbanceForm } from "./scaledPhysicalDisturbanceForm";

export function decomposePhysicalDisturbanceForm(
  motion: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  error: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  omega: number,
): AutoMovieCorePhysicalDisturbanceForm.IDecomposeResultItem[] {
  const length: number = Math.hypot(motion.x, motion.z);
  if (length <= PHYSICAL_ICP_PLANNER_TOOLS_EPSILON)
    return [{ b: error, rate: omega * PHYSICAL_ICP_CONTROLLER_ZULU.kpOrthogonal, gain: PHYSICAL_ICP_CONTROLLER_ZULU.kpOrthogonal }];
  const u: AutoMovieCorePhysicalIcpPlannerTools.IFloor = scaledPhysicalDisturbanceForm(
    motion,
    1 / length,
  );
  const along: AutoMovieCorePhysicalIcpPlannerTools.IFloor = scaledPhysicalDisturbanceForm(
    u,
    error.x * u.x + error.z * u.z,
  );
  return [
    {
      b: along,
      rate: omega * PHYSICAL_ICP_CONTROLLER_ZULU.kpParallel,
      gain: PHYSICAL_ICP_CONTROLLER_ZULU.kpParallel,
    },
    {
      b: addPhysicalDisturbanceForm(error, along, -1),
      rate: omega * PHYSICAL_ICP_CONTROLLER_ZULU.kpOrthogonal,
      gain: PHYSICAL_ICP_CONTROLLER_ZULU.kpOrthogonal,
    },
  ];
}
