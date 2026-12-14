import type { IAutoMovieFitChainToTargetProps } from "@automovie/interface";

/**
 * Source end articulation and clinical mappings corresponding to completed FK
 * frames.
 */
export type IProps = Pick<
  IAutoMovieFitChainToTargetProps,
  "skeleton" | "chain" | "jointAxes" | "restFrames"
>;
