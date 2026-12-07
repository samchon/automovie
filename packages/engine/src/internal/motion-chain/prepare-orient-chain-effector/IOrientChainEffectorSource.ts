import type { IAutoMovieFitChainToTargetProps } from "@automovie/interface";

/**
 * The fields of a fit request that its orientation reads.
 */
export type IOrientChainEffectorSource = Pick<
  IAutoMovieFitChainToTargetProps,
  | "skeleton"
  | "chain"
  | "topology"
  | "jointAxes"
  | "restFrames"
  | "effectorRotation"
>;
