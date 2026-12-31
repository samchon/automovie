import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

/** A section station with its outline and optional curve to the next section. */
export function declareSketchSection<D extends string = never>(
  station: IAutoMovieModelDeclaration.IExpression<D>,
  outline: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISection, D>["outline"],
  curve?: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISection, D>["curve"],
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISection, D> {
  return curve === undefined ? { station, outline } : { station, outline, curve };
}
