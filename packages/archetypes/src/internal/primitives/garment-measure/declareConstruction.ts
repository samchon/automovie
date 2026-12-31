import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** Keep one authored flat-chart construction unchanged. */
export function declareConstruction<Value extends IAutoMovieGarmentDeclaration.Construction>(input: Value): Value {
  return input;
}
