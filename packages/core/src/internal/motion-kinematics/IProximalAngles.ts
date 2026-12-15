import { AutoMovieCoreHingedArmSwivel } from "../../kinematics/inverse/AutoMovieCoreHingedArmSwivel";
import type { IProximal } from "./IProximal";

/**
 * The root's and the mid joint's angles at a swivel's pose.
 */
export type IProximalAngles = (
  posed: AutoMovieCoreHingedArmSwivel.IPoseResult,
) => IProximal;
