import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * A length of an animal's body: a number is a fraction of the height at the
 * withers, and an expression is in metres over the dimensions of the animal's
 * own draw, as a neck's radius that the compiler finds from its girth.
 */
export type QuadrupedProportion =
  | number
  | IAutoMovieModelDeclaration.IQuantity<string>
  | IAutoMovieModelDeclaration.IArithmetic<string>;
