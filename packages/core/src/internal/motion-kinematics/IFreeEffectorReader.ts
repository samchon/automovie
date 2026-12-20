import { AutoMovieGeometryHingedArmSwivel } from "@automovie/geometry";
import type { IFreeEffector } from "./IFreeEffector";

/**
 * The end joint's free angles at a swivel's pose.
 */
export type IFreeEffectorReader = (
  posed: AutoMovieGeometryHingedArmSwivel.IPoseResult,
) => IFreeEffector;
