import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** State one right-triangle relation without evaluating it. */
export function declareMeasureTriangle<Dimension extends string>(
  input: IAutoMovieModelDeclaration.ITriangle<Dimension>,
): IAutoMovieModelDeclaration.ITriangle<Dimension> {
  return { ...input };
}
