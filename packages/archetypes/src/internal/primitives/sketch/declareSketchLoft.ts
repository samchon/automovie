import type {
  IAutoMovieConstructionAxis,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

/** One profile loop lofted through bound sections, level by default. */
export function declareSketchLoft<D extends string = never>(
  sections: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISection, D>[],
  axis?: IAutoMovieModelDeclaration.IBind<IAutoMovieConstructionAxis, D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ILoft, D> {
  const chosen: IAutoMovieModelDeclaration.IBind<IAutoMovieConstructionAxis, D> =
    axis ?? { type: "level", origin: null };
  return {
    type: "loft",
    name: "profile",
    axis: chosen,
    loops: [{ name: "outer", sections }],
  };
}
