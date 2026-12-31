import type {
  IAutoMoviePartRef,
  IAutoMoviePartSeam,
  IAutoMoviePartSeamPolicy,
} from "@automovie/interface";

/** State one visual surface join between two child boundaries. */
export function declarePartSeam(
  a: IAutoMoviePartRef,
  b: IAutoMoviePartRef,
  policy: IAutoMoviePartSeamPolicy,
  options?: Pick<IAutoMoviePartSeam, "when">,
): IAutoMoviePartSeam {
  return options !== undefined ? { ...options, a, b, policy } : { a, b, policy };
}
