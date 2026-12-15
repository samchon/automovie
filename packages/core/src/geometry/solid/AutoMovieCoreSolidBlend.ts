import type { IAutoMovieBlendCrossJet } from "@automovie/interface";

import { solidBlendBasis } from "../../internal/solid-join/solidBlendBasis";
import { solidBlendJet } from "../../internal/solid-join/solidBlendJet";

/**
 * One column of the blend surface between two rails: the quintic Hermite span
 * in the blend's cross parameter `w` from the start ribbon (`w = 0`) to the end
 * ribbon (`w = 1`).
 *
 * The quintic Hermite basis interpolates a point and its first and second
 * derivatives at both ends, so the column leaves the start surface with the
 * start ribbon's jet and arrives on the end surface with the end ribbon's,
 * which with smooth, regular and compatible ribbon fields makes the blend G2 to
 * both surfaces (`AutoMovieCoreSolidRibbon`; Hartmann 2001, parametric G^n
 * blending; the Coons-type strip of `docs/techniques/surface-composition.md`).
 * The start ribbon's `first` points from its rail into the blend; the end
 * ribbon's `first` is the derivative at `w = 1` in increasing `w`, from the
 * blend into the end surface. Their lengths are the blend's laws: each ribbon's
 * scale is set by its caller, as the chord between the rails over the cross
 * derivative's length. This sets the endpoint derivative lengths to that chord;
 * the Hermite span does not bound its interior speed or bulge.
 */
export namespace AutoMovieCoreSolidBlend {
  /**
   * The column at a share of the cross parameter.
   *
   * @param start The start rail's ribbon, `first` into the blend.
   * @param end The end rail's ribbon, `first` along increasing `w` into the end
   *   surface.
   * @param w Share of the column, 0 the start rail and 1 the end rail; a share
   *   outside reads the quintic past its ends.
   * @returns The point and its `w` derivatives.
   */
  export function jet(
    start: IAutoMovieBlendCrossJet,
    end: IAutoMovieBlendCrossJet,
    w: number,
  ): IAutoMovieBlendCrossJet {
    return solidBlendJet(start, end, w);
  }

  /**
   * The quintic Hermite basis and its first two derivatives at a share: the
   * weights of the start point, its first and second derivatives, the end's
   * second and first derivatives and the end point.
   *
   * @param t Share of the span.
   * @returns Three rows of six weights: values, first and second derivatives.
   */
  export function basis(t: number): number[][] {
    return solidBlendBasis(t);
  }
}
