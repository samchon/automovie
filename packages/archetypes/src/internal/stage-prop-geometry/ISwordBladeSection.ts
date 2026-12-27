import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** One section of a blade across the straight line from its shoulder to its point. */
export interface ISwordBladeSection<D extends string> {
  /** Its place as a share of the blade's length, from 0 at the shoulder to 1 at the point. */
  readonly at: number;

  /** Its corners from the edge along the `+X` flat to the back, and along the other flat home. */
  readonly corners: readonly {
    readonly x: number;
    readonly z: IAutoMovieModelDeclaration.IBind<number, D>;
  }[];
}
