import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

/**
 * An arm's chain: its joints and segment rotations (`resolveHumanArmChain`).
 */
export type IHumanArmMotionBoundChain = Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes">;
