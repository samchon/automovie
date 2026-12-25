import type { IAutoMovieVector3 } from "@automovie/interface";

/** What a line passes in its own space, in order: a point it runs through, or a round body it runs over. */
export type ILineStop = ILineStop.IPoint | ILineStop.IRound;
export namespace ILineStop {
  /** An end or a guide. */
  export interface IPoint {
    readonly type: "point";
    readonly at: IAutoMovieVector3;
  }

  /** A sphere, or an endless cylinder along `axis`. */
  export interface IRound {
    readonly type: "round";
    readonly at: IAutoMovieVector3;
    readonly radius: number;

    /** Unit direction of a cylinder, or `null` for a sphere. */
    readonly axis: IAutoMovieVector3 | null;

    /** Out of the centre toward the side on which the line passes, or `null` for the shorter way. */
    readonly side: IAutoMovieVector3 | null;
  }
}
