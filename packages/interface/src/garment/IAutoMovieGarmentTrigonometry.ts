import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/** Dimensionless projection of an angle in degrees. */
export interface IAutoMovieGarmentTrigonometry {
  readonly type: "sin" | "cos";
  readonly degrees: IAutoMovieGarmentDeclaration.Formula;
}
