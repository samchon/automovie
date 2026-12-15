import type {
  IAutoMovieHumanHeadNeck,
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieHumanHeadNeckScalars,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadNeckScalarsAxis } from "../../../internal/head/head-neck-scalars/humanHeadNeckScalarsAxis";
import { humanHeadNeckScalarsCreate } from "../../../internal/head/head-neck-scalars/humanHeadNeckScalarsCreate";
import { humanHeadNeckScalarsHeight } from "../../../internal/head/head-neck-scalars/humanHeadNeckScalarsHeight";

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
   */
  export function height(
    input: IAutoMovieHumanHeadNeckCurves.IInputs,
    side: number,
  ): IAutoMovieViewPart.IOutline {
    return humanHeadNeckScalarsHeight(input, side);
  }
}
