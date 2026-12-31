import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

/** Several closed drawing bodies shown together on one part. */
export function declareSketchGroup<D extends string = never>(
  bodies: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IGroup, D>["bodies"],
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IGroup, D> {
  return { type: "group", bodies };
}
