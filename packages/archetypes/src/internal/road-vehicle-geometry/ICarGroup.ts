import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { CarAffordance } from "./CarAffordance";
import type { CarDimension } from "./CarDimension";

/** One group of a car's declaration, such as its doors or wheels. */
export type ICarGroup = Pick<
  IAutoMovieModelDeclaration<CarAffordance, CarDimension>,
  "parts" | "fits" | "connections" | "joints" | "sites"
> & {
  /** What ties those of its joints that go with another one. */
  readonly couplings?: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelCoupling, CarDimension>[];
};
