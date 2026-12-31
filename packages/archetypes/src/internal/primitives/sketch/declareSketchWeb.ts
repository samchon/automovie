import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartWeb,
} from "@automovie/interface";

/** An articulated web spanning lines of places. */
export function declareSketchWeb<D extends string = never>(
  input: IAutoMovieModelDeclaration.IBind<IAutoMoviePartWeb, D>,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartWeb, D> {
  return input;
}
