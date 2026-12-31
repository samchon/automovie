import type { IAutoMovieModelConstraint } from "@automovie/interface";

/** State one linear row coupling draw dimensions. */
export function declareDrawConstraint<Dimension extends string>(
  input: IAutoMovieModelConstraint<Dimension>,
): IAutoMovieModelConstraint<Dimension> {
  return { ...input };
}
