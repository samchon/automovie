import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

/** A box with all twelve edges cut back by one inset. */
export function declareSketchBevel<D extends string = never>(
  box: IAutoMovieModelDeclaration.IBind<Omit<IAutoMovieModelDrawing.IBevel, "type">, D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IBevel, D> {
  return { type: "bevel", ...box };
}
