import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** A hinge in the middle whose turn reverses only for the stated axis directions. */
export interface IMidlineTurn<Dimension extends string> {
  readonly of: string;
  readonly enabled: IAutoMovieModelDeclaration.IExpression<Dimension>;
}
