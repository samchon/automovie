import type {
  IAutoMovieHumanHeadNeck,
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieHumanHeadNeckScalars,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadNeckScalarsAxis } from "../internal/head/head-neck-scalars/humanHeadNeckScalarsAxis";
import { humanHeadNeckScalarsCreate } from "../internal/head/head-neck-scalars/humanHeadNeckScalarsCreate";
import { humanHeadNeckScalarsHeight } from "../internal/head/head-neck-scalars/humanHeadNeckScalarsHeight";

/** Original neck scalar controls and their declared radius-dependent bases, before numerical closure or any point/loft consumer. */
export namespace AutoMovieHumanHeadNeckScalars {
  /** The retained mean/pose coefficients declare this affine lower source, not a Taylor continuation of emitted geometry. */
  export function axis(
    neck: Pick<IAutoMovieHumanHeadNeck, "x" | "level" | "backSlope">,
  ): IAutoMovieHumanHeadNeckScalars.IAxis {
    return humanHeadNeckScalarsAxis(neck);
  }

  /** Author common controls before the radius-dependent side-site/height trial; no external anterior-support estimate constrains front X. */
  export function create(
    input: IAutoMovieHumanHeadNeckCurves.IInputs,
    first: number,
    lower: number,
    upper: number,
  ): IAutoMovieHumanHeadNeckScalars.IOutput {
    return humanHeadNeckScalarsCreate(input, first, lower, upper);
  }

  /**
   * Four C2 height spans through the public named heights in their actual
   * trial clock. Side phase comes from this section's AP-plane construction,
   * not a measured clinical phase or a native quarter boundary. Zero height
   * jets remain an explicit smooth authoring choice.
   *
   * @evidence contracts/common.md#principled-implementation Uses actual trial phase and public named heights to declare four flat-two-jet quintic spans in the original finite clock.
   * @evidence contracts/common.md#clear-and-simple-design This control author performs no root search, source evaluation or geometry preparation; its explicit phase comes from the one trial owner.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Contains no fixed anatomical angle, person selector, copied coordinate, target adjustment or sampled refit.
   * @evidence contracts/common.md#meaningful-documentation States the parameter clock, named heights, authoring jets and distinction from native quarters or measured clinical sites.
   * @evidence contracts/performance.md#efficient-algorithms Copies exactly five scalar knots after open-half phase admission.
   * @evidenceExclude contracts/performance.md#reuse-equivalent-work This fixed-size control declaration coordinates no repeated source request or preparation.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns a caller-owned numeric knot array and retains no callback, prepared source or process.
   */
  export function height(
    input: IAutoMovieHumanHeadNeckCurves.IInputs,
    side: number,
  ): IAutoMovieViewPart.IOutline {
    return humanHeadNeckScalarsHeight(input, side);
  }
}
