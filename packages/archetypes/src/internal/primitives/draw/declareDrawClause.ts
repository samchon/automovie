import type { IAutoMovieModelDraw } from "@automovie/interface";

/** State one conditionally enabled group of draw measures. */
export function declareDrawClause<Dimension extends string>(
  input: IAutoMovieModelDraw.IClause<Dimension>,
): IAutoMovieModelDraw.IClause<Dimension> {
  return { ...input };
}
