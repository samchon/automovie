import { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import type { IFreeEffector } from "./IFreeEffector";

/**
 * The end joint's free angles at a swivel's pose.
 */
export type IFreeEffectorReader = (
  posed: AutoMovieGeometryHingedArmSwivel.IPoseResult,
) => IFreeEffector;
