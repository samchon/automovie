import type {
  IAutoMovieConstructionAxis,
  IAutoMovieConstructionOutline,
  IAutoMovieConstructionView,
  IAutoMovieVector3,
  IAutoMovieViewPart,
} from "@automovie/interface";

import * as implementation from "../internal/construction/humanConstructionView";

/**
 * A body part's view record in the construction tree (`IAutoMovieConstructionView`)
 * from the operator's part the part's own laws built (`AutoMovieHumanSiteViewPart`):
 * the same stations, outlines, fullness owner, closure, order and samples,
 * moved from the kernel's millimetres to the tree's metres, with the axis as
 * the data record the engine rebuilds the same frame from. Nothing is
 * recomputed, so the part the tree realizes is the part the laws built.
 */
export namespace AutoMovieHumanConstructionView {
  /** Metres per millimetre: the tree's unit over the kernel's. */
  export const METRES = implementation.METRES;

  /**
   * The view record.
   *
   * @param part The operator's part, millimetres.
   * @param axis The part's axis record, metres, naming the frame the part was lofted in.
   * @returns The view, metres.
   */
  export function of(
    part: IAutoMovieViewPart,
    axis: IAutoMovieConstructionAxis,
  ): IAutoMovieConstructionView {
    return implementation.of(part, axis);
  }

  /**
   * A point from millimetres.
   *
   * @param p The point, mm.
   * @returns The point, metres.
   */
  export function point(p: readonly number[]): IAutoMovieVector3 {
    return implementation.point(p);
  }

  /**
   * A direction, unscaled.
   *
   * @param d The direction.
   * @returns The same direction as a record.
   */
  export function direction(d: readonly number[]): IAutoMovieVector3 {
    return implementation.direction(d);
  }

  /**
   * A complete length-valued source curve in metres, retaining its parameter,
   * scalar range and jets with respect to the normalized source parameter.
   * Those jets have the value's units; they are not station derivatives.
   *
   * @param outline The curve, millimetres of station and value.
   * @returns The curve, metres.
   */
  export function length(
    outline: IAutoMovieViewPart.IOutline,
  ): IAutoMovieConstructionOutline {
    return implementation.length(outline);
  }
}
