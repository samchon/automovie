import type { IAutoMoviePartFixed, IAutoMoviePartRef } from "@automovie/interface";

/** Join two ports rigidly with optional choice gating. */
export function declarePartFixed(
  from: IAutoMoviePartRef,
  to: IAutoMoviePartRef,
  options?: Pick<IAutoMoviePartFixed, "when">,
): IAutoMoviePartFixed {
  return options !== undefined
    ? { ...options, type: "fixed", from, to }
    : { type: "fixed", from, to };
}
