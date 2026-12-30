import type {
  IAutoMovieConstructionAxis,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

export function declareProfileLoft<D extends string>(
  sections: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISection, D>[],
  axis: IAutoMovieModelDeclaration.IBind<IAutoMovieConstructionAxis, D> = {
    type: "level",
    origin: null,
  },
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ILoft, D> {
  return {
    type: "loft",
    name: "profile",
    axis,
    loops: [{ name: "outer", sections }],
  };
}
