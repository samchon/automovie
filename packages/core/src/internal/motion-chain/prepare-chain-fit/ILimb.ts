import type { IAutoMovieFitChainToTargetProps } from "@automovie/interface";

/**
 * What a limb's chain fits share across every source pose: the rig, the chain
 * and its clinical tables.
 */
export type ILimb = Pick<
  IAutoMovieFitChainToTargetProps,
  "skeleton" | "chain" | "topology" | "jointAxes" | "restFrames"
>;
