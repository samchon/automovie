import type { IAutoMovieModelChoice } from "@automovie/interface";

/** State one discrete choice axis and its options unchanged. */
export function declareDrawChoice<Dimension extends string, Name extends string>(
  input: IAutoMovieModelChoice<Dimension, Name>,
): IAutoMovieModelChoice<Dimension, Name> {
  return { ...input };
}
