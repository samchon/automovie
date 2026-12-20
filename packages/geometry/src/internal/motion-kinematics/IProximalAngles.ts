import { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import type { IProximal } from "./IProximal";

/**
 * The root's and the mid joint's angles at a swivel's pose.
 */
export type IProximalAngles = (
  posed: AutoMovieGeometryHingedArmSwivel.IPoseResult,
) => IProximal;
