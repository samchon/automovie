import type { IAutoMovieModelDeclaration, IAutoMovieModelElement } from "@automovie/interface";

/** One round rod of a field implement. */
export interface IStageImplementRod extends Omit<
  IAutoMovieModelElement,
  "shape"
> {
  /** Radius in metres. */
  radius: IAutoMovieModelDeclaration.IBind<number, "length" | "shaftDiameter">;

  /** Length along the implement in metres. */
  height: IAutoMovieModelDeclaration.IBind<number, "length" | "shaftDiameter">;
}
