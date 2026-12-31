import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentTrigonometry,
} from "@automovie/interface";

/** Read the sine of an angle in degrees. */
export function declareSin(degrees: IAutoMovieGarmentDeclaration.Formula): IAutoMovieGarmentTrigonometry {
  return { type: "sin", degrees };
}
