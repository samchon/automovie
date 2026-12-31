import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartWeb,
} from "@automovie/interface";

/** A closed web drawn over named coaxial sectors. */
export function declareSketchCover<D extends string = never>(
  input: IAutoMovieModelDeclaration.IBind<IAutoMoviePartWeb.ICover, D>,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartWeb.ICover, D> {
  return input;
}
