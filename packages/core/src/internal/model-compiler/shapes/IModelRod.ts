import type { IAutoMovieModelShapeStrut } from "@automovie/interface";

/** A bar's thickness in metres and its ends. */
export interface IModelRod {
  readonly radius?: number | undefined;
  readonly section?: IAutoMovieModelShapeStrut.ISection | undefined;
  readonly round?: boolean | undefined;
}
