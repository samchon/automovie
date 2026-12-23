import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { CarDimension } from "./CarDimension";

/** One sheet of a car's body and the connection that sets it. */
export interface ICarSheet {
  part: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, CarDimension>;
  connection: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, CarDimension>;
}
