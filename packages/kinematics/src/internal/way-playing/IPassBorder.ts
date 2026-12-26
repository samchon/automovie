import type { IAutoMovieVector3 } from "@automovie/interface";

/** What two passes of a path share at the point between them. */
export interface IPassBorder {
  /** The velocity in the axes of both passes, or `null` where nothing is to be added. */
  readonly velocity: IPassBorder.IShared | null;

  /** The turning speed in degrees a second likewise. */
  readonly rate: IPassBorder.IShared | null;
}
export namespace IPassBorder {
  /** One vector in the axes of the pass before and in those of the pass after. */
  export interface IShared {
    readonly before: IAutoMovieVector3;
    readonly after: IAutoMovieVector3;
  }
}
