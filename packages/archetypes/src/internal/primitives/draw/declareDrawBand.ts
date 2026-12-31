import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSource,
} from "@automovie/interface";

/** State a published inclusive range with its unit and source. */
export function declareDrawBand<
  Minimum extends IAutoMovieModelDeclaration.IExpression<never>,
  Maximum extends IAutoMovieModelDeclaration.IExpression<never>,
>(
  unit: AutoMovieModelUnit,
  minimum: Minimum,
  maximum: Maximum,
  source: IAutoMovieModelSource,
  options?: Pick<IAutoMovieModelBand, "whole">,
): IAutoMovieModelBand<Minimum | Maximum> {
  const band: IAutoMovieModelBand<Minimum | Maximum> = {
    minimum,
    maximum,
    unit,
    source,
  };
  return options?.whole === true ? { ...band, whole: true } : band;
}
