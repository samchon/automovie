import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { CarDimension } from "./CarDimension";
import type { ICarBody } from "./ICarBody";

export interface ICarClass {
  readonly body: ICarBody;
  readonly sizes: Readonly<Partial<Record<CarDimension, number | IAutoMovieModelDeclaration.IArithmetic<never>>>>;
}
