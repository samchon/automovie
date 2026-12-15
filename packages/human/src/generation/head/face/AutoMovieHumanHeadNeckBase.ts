import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanHeadNeckBase,
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieResult,
  IAutoMovieViewSection,
} from "@automovie/interface";

import { humanHeadNeckBaseCreate } from "../../../internal/head/head-neck-base/humanHeadNeckBaseCreate";

/** Explicit positive-radius selection of one shared named-height neck family. */
export namespace AutoMovieHumanHeadNeckBase {
  /**
   * Each trial owns its actual side phase, height partition and complete
   * original GL8 K/2K integral. This family has no asserted convexity or
   * monotonicity in radius. A bounded interior search selects an observed
   * finite sign bracket; Illinois then retains that bracket. Failure to find
   * one is a search refusal, not a proof that no admissible root exists. The
   * selected numeric declarations must meet the original 128eps residual.
   */
  export function create(
    input: IAutoMovieHumanHeadNeckCurves.IInputs,
    template: IAutoMovieViewSection.ISection,
    extents: IAutoMovieHumanHeadNeckCurves.ISupportExtents,
    first: number,
    lower: number,
    upper: number,
    work?: IAutoMovieHumanHeadNeckCurves.IWork,
  ): IAutoMovieResult<IAutoMovieHumanHeadNeckBase.IOutput, IAutoMovieGeometryError, null> {
    return humanHeadNeckBaseCreate(
      input,
      template,
      extents,
      first,
      lower,
      upper,
      work,
    );
  }
}
