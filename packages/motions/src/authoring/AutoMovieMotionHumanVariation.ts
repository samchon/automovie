import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * A performer's measured quantities: each interpolated between novice and
 * expert by skill, then scattered by a draw keyed by seed, performer, action,
 * instance and quantity, so draws replay when the chain's order or membership
 * changes (motion laws, variation.md).
 */
export namespace AutoMovieMotionHumanVariation {
  /**
   * A measured quantity for this performer and occurrence.
   *
   * @param context The occurrence's context.
   * @param props The quantity's key, its novice and expert values and the scatter.
   * @returns The value.
   */
  export function quantity(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IQuantity,
  ): number {
    return pendingAuthoringMember("AutoMovieMotionHumanVariation.quantity", "L26", [context, props]);
  }
}
