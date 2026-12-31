import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** The nose's place, fractions of the height at the withers. */
export interface IQuadrupedProportionsNose {
  /** Below the poll. */
  drop: number;

  /** Ahead of the poll. */
  ahead: IAutoMovieModelDeclaration.IExpression<never>;
}
