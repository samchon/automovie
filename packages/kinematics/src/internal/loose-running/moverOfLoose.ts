import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseMover } from "./ILooseMover";

/**
 * Classify how a loose part follows its body purely kinematically without dynamics simulation.
 *
 * Jointed loose parts follow their body pose (`"pose"`). Sheets, cords, and other secondary
 * loose parts follow by local curve lag (`"lag"`). Dynamics simulation is excluded from Kinematics.
 */
export function moverOfLoose(
  { staging }: Pick<ITimed, "staging" | "schedule">,
  { body, loose }: AutoMoviePhysicsLooseSimulation.IPart,
): ILooseMover {
  if (loose === null) return POSE;
  const part = staging.bodies[body]?.rig.rig.loose?.[loose];
  if (part === undefined || part.type === "joints") return POSE;
  return LAG;
}

const POSE: ILooseMover = { by: "pose", from: Infinity };
const LAG: ILooseMover = { by: "lag", from: Infinity };
