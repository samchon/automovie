import { AutoMovieCoreHingedArmSwivel } from "../../kinematics/inverse/AutoMovieCoreHingedArmSwivel";
import type { IFreeEffector } from "./IFreeEffector";

/**
 * The end joint's free angles at a swivel's pose.
 */
export type IFreeEffectorReader = (
  posed: AutoMovieCoreHingedArmSwivel.IPoseResult,
) => IFreeEffector;
