import type { IAutoMovieVector3 } from "@automovie/interface";

/** A sleeve particle in the straight arm frame. */
export interface IShirtSection {
  readonly offset: number;
  readonly travel: number;
  readonly radial: IAutoMovieVector3;
}
