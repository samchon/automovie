import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { CarDimension } from "./CarDimension";
import type { ICarBody } from "./ICarBody";

/** What the name of a class of car stands for. */
export interface ICarClass {
  /** Its body. */
  body: ICarBody;

  /** Its own sizes where its author states none. */
  sizes: Readonly<Partial<Record<CarDimension, number | IAutoMovieModelDeclaration.IArithmetic<never>>>>;
}
