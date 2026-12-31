import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentTrigonometry,
} from "@automovie/interface";

/** Read the cosine of an angle in degrees. */
export function declareCos(degrees: IAutoMovieGarmentDeclaration.Formula): IAutoMovieGarmentTrigonometry {
  return { type: "cos", degrees };
}
