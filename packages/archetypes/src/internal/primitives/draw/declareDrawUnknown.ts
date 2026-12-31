import type { IAutoMovieModelUnknown } from "@automovie/interface";

/** State one measure the model finds from its equations. */
export function declareDrawUnknown(input: IAutoMovieModelUnknown): IAutoMovieModelUnknown {
  return { ...input };
}
