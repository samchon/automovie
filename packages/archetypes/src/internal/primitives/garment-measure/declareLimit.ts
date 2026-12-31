import type { IAutoMovieGarmentLimit } from "@automovie/interface";

/** State one admitted range of a figure without evaluating it here. */
export function declareLimit(input: IAutoMovieGarmentLimit): IAutoMovieGarmentLimit {
  return { ...input };
}
