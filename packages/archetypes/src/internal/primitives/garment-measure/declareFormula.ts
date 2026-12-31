import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** Keep one authored formula unchanged for the compiler. */
export function declareFormula<Value extends IAutoMovieGarmentDeclaration.Formula>(input: Value): Value {
  return input;
}
