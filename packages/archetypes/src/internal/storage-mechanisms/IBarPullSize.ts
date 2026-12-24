import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** The three sizes of a bar pull, metres. */
export interface IBarPullSize<D extends string> {
  /** From one end of the bar to the other. */
  readonly length: IAutoMovieModelDeclaration.IBind<number, D>;

  /** Of the bar and of its two feet. */
  readonly diameter: IAutoMovieModelDeclaration.IBind<number, D>;

  /** Between the bar and the face it stands on, where the fingers go. */
  readonly clearance: IAutoMovieModelDeclaration.IBind<number, D>;
}
