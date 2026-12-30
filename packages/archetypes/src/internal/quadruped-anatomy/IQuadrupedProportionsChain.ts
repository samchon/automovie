import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { QuadrupedChainOffsets } from "./QuadrupedChainOffsets";

/**
 * A limb's four bars as a source rig states them. The compiler scales them by
 * one factor until the sole meets the floor with the top joint at its height.
 */
export interface IQuadrupedProportionsChain {
  /** Each bar's end from its top, from the top of the limb down. */
  offsets: QuadrupedChainOffsets;

  /** The top joint's height, a fraction of the height at the withers. */
  joint: IAutoMovieModelDeclaration.IExpression<never>;
}
