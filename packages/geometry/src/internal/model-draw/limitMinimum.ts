import type { IAutoMovieCompilerQueryContext, IAutoMovieModelLimit } from "@automovie/interface";

import type { IModelMeasure } from "./IModelMeasure";
import { modelBound } from "./modelBound";

/** The lower bound of a limit, and how far its own arithmetic may have moved it. */
export function limitMinimum(
  { minimum, unit }: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelLimit>,
  constants?: Map<object, IModelMeasure>,
): { readonly minimum: number | string | null; readonly minimumError: number } {
  if (minimum === null || typeof minimum !== "object") return { minimum, minimumError: 0 };
  const { value, error = 0 }: IModelMeasure = modelBound(minimum, unit, constants);
  return { minimum: value, minimumError: error };
}
