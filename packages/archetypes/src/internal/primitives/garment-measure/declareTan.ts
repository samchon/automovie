import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentTangent,
} from "@automovie/interface";

/** Resolve a pattern slope from an authored angle in degrees. */
export function declareTan(degrees: IAutoMovieGarmentDeclaration.Formula): IAutoMovieGarmentTangent {
  return { type: "tan", degrees };
}
