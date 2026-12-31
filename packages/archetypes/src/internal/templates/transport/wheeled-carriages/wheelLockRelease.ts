import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Free lever travel in degrees before the shoe reaches the tyre, using the arc of the stated throw. */
export function wheelLockRelease<D extends string>(
  travel: IAutoMovieModelDeclaration.IExpression<D>,
  reach: IAutoMovieModelDeclaration.IExpression<D>,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return {
    operator: "*",
    left: { operator: "/", left: 180, right: Math.PI },
    right: { operator: "/", left: travel, right: reach },
  };
}
