import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** Declare an opening passage requirement without evaluating its fit. */
export function declarePassage(
  input: IAutoMovieGarmentDeclaration.IPassage,
): IAutoMovieGarmentDeclaration.IPassage {
  return { ...input };
}
