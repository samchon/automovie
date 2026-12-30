import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** A rounded end centred between the loin and point of buttock. */
export interface IQuadrupedProportionsCroup {
  /** Centre above the hip joints in metres. */
  rise: IAutoMovieModelDeclaration.IBind<number, string>;

  /** Centre behind the hip joints as a fraction of withers height. */
  behind: IAutoMovieModelDeclaration.IExpression<never>;

  /** Distance from centre to loin in metres. */
  depth: IAutoMovieModelDeclaration.IBind<number, string>;
}
