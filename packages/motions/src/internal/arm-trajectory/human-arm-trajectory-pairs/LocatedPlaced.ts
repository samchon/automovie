import type { IAutoMovieMotionHumanArmJacobian } from "@automovie/interface";

/**
 * A site follows the joint chain without reading any collider probes.
 */
export type LocatedPlaced = (
  arm: number,
) => IAutoMovieMotionHumanArmJacobian.IChain;
