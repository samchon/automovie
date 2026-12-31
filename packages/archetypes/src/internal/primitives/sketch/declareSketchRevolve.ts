import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

/** A profile revolved around local Y, optionally over a stated arc. */
export function declareSketchRevolve<D extends string = never>(
  profile: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, D>["profile"],
  arc?: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, D>["arc"],
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, D> {
  return {
    type: "revolve",
    profile,
    ...(arc === undefined ? {} : { arc }),
  };
}
