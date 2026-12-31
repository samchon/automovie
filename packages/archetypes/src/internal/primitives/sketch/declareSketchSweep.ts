import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieSweep,
} from "@automovie/interface";

/** A swept closed form carried along its spine. */
export function declareSketchSweep<D extends string = never>(
  sweep: IAutoMovieModelDeclaration.IBind<IAutoMovieSweep, D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISweep, D> {
  return { type: "sweep", sweep };
}
