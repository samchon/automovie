import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * One bar of a clock's reading, by its middle and its size. Each is a share of the
 * display's height, from the middle of the reading.
 */
export interface IClockStroke {
  x: IAutoMovieModelDeclaration.IExpression<never>;
  y: IAutoMovieModelDeclaration.IExpression<never>;
  width: IAutoMovieModelDeclaration.IExpression<never>;
  height: IAutoMovieModelDeclaration.IExpression<never>;
}
