import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * The laws of the dimensions an author left open.
 *
 * A dimension with a law reports an author's own value. A family whose lesser
 * sizes follow its greater ones by an authored share therefore states those
 * laws only for the sizes its author did not give.
 *
 * @param fixed The sizes the author gave; an undefined one counts as open.
 * @param laws The law of each lesser size.
 * @returns The laws of exactly the open sizes.
 */
export function openLaws<D extends string>(
  fixed: Readonly<Partial<Record<D, number | undefined>>>,
  laws: Readonly<
    Partial<Record<D, IAutoMovieModelDeclaration.IArithmetic<D>>>
  >,
): Partial<Record<D, IAutoMovieModelDeclaration.IArithmetic<D>>> {
  const open: Partial<Record<D, IAutoMovieModelDeclaration.IArithmetic<D>>> =
    {};
  for (const key of Object.keys(laws) as D[])
    if (fixed[key] === undefined) open[key] = laws[key];
  return open;
}
