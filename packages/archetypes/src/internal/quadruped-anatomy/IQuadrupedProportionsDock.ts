import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** The tail's root beside the hip joints, fractions of the height at the withers. */
export interface IQuadrupedProportionsDock {
  /** Above the hip joints. */
  rise: number;

  /** Behind the hip joints. */
  behind: IAutoMovieModelDeclaration.IExpression<never>;
}
