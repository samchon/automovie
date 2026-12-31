import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** State one unknown that the compiler solves without checking it here. */
export function declareUnknown(input: IAutoMovieGarmentDeclaration.IUnknown): IAutoMovieGarmentDeclaration.IUnknown {
  return { ...input };
}
