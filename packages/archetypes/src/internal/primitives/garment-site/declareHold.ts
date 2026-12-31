import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** Declare an opening support hold without evaluating its level. */
export function declareHold(
  input: IAutoMovieGarmentDeclaration.IHold,
): IAutoMovieGarmentDeclaration.IHold {
  return { ...input };
}
