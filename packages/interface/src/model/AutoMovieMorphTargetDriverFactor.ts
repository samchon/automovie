import type { IAutoMovieMorphTargetExpressionFactor } from "./IAutoMovieMorphTargetExpressionFactor";
import type { IAutoMovieMorphTargetJointFactor } from "./IAutoMovieMorphTargetJointFactor";

/** One declared value that a morph target driver multiplies, by what it reads. */
export type AutoMovieMorphTargetDriverFactor =
  | IAutoMovieMorphTargetJointFactor
  | IAutoMovieMorphTargetExpressionFactor;
