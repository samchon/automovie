import type { IAutoMovieModelDeclaration, IAutoMovieModelElement } from "@automovie/interface";

/** One round rod of a field implement. */
export interface IStageImplementRod extends Omit<
  IAutoMovieModelElement,
  "shape"
> {
  /** Radius in metres, of the lower end where the rod tapers. */
  radius: IAutoMovieModelDeclaration.IBind<number, "length" | "shaftDiameter">;

  /** Radius of the upper end of a tapering rod in metres; absent on a straight one. */
  top?: IAutoMovieModelDeclaration.IBind<number, "length" | "shaftDiameter">;

  /** Length along the implement in metres. */
  height: IAutoMovieModelDeclaration.IBind<number, "length" | "shaftDiameter">;
}
