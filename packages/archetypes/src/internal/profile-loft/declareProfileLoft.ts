import type {
  IAutoMovieConstructionAxis,
  IAutoMovieConstructionLoft,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

export function declareProfileLoft<D extends string>(
  sections: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieConstructionLoft.ISection, D>[],
  axis: IAutoMovieModelDeclaration.IBind<IAutoMovieConstructionAxis, D> = {
    type: "level",
    origin: null,
  },
): IAutoMovieModelDeclaration.IBind<IAutoMovieConstructionLoft, D> {
  return {
    type: "loft",
    name: "profile",
    axis,
    loops: [{ name: "outer", sections }],
  };
}
