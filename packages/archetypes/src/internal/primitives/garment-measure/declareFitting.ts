import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** State one length-fitting step without solving or checking it here. */
export function declareFitting(input: IAutoMovieGarmentDeclaration.IFitting): IAutoMovieGarmentDeclaration.IFitting {
  return { ...input };
}
