import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { QuadrupedProportion } from "./QuadrupedProportion";

/**
 * Reference shape in metres. Each species' table tells which of them were
 * measured and which are estimated.
 */
export interface IQuadrupedBodyProfileMeasures {
  /**
   * Reference withers height used to normalize all lengths.
   */
  withers: number;

  /**
   * Shoulder landmark to rear buttock landmark along the forward axis.
   */
  body: IAutoMovieModelDeclaration.IExpression<never>;

  /**
   * Straight neck control length.
   */
  neck: IAutoMovieModelDeclaration.IExpression<never>;

  /**
   * Neck cylinder radius, not circumference.
   */
  neckRadius: QuadrupedProportion;

  /**
   * How far along the neck its coat passes into the trunk and into the head; the
   * radius when absent.
   */
  neckBlend?: number;

  /**
   * Head capsule's complete axial extent, including both end caps.
   */
  head: number;

  /**
   * Head capsule's radius; less than half of its axial extent. Here and in
   * `neckRadius` an expression states a radius that the compiler finds.
   */
  headRadius: QuadrupedProportion;

  /**
   * Straight tail control length.
   */
  tail: IAutoMovieModelDeclaration.IExpression<never>;
}
