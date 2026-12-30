import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * An authored measurement times a dimensionless authored share.
 *
 * @param share The dimensionless factor.
 * @param value The measurement.
 * @returns The declared product.
 */
export function scaled<D extends string>(
  share: IAutoMovieModelDeclaration.IBind<number, D>,
  value: IAutoMovieModelDeclaration.IBind<number, D>,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return { operator: "*", left: share, right: value };
}
