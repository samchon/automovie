import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { QuadrupedProportion } from "./QuadrupedProportion";

/** A straight axial bar stated by its length and its slope. */
export interface IQuadrupedProportionsRay {
  /** The bar's length, a fraction of the height at the withers. */
  length: QuadrupedProportion;

  /**
   * Its direction, degrees above straight ahead: -90 points straight down and
   * -180 straight back.
   */
  pitch: IAutoMovieModelDeclaration.IExpression<never>;
}
