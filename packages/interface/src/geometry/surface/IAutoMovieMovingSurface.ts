import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";

/** A surface over world X and Z that may move in time, such as water or ground. */
export interface IAutoMovieMovingSurface {
  /** Read the whole surface at one second. */
  readonly at: (t: number) => (x: number, z: number) => IAutoMovieMovingSurface.IPoint;
}

/** Named shapes of `IAutoMovieMovingSurface`. */
export namespace IAutoMovieMovingSurface {
  /** The surface at one world X and Z. */
  export interface IPoint {
    /** World Y, metres. */
    readonly height: number;

    /** The unit upward normal. */
    readonly normal: IAutoMovieVector3;

    /** World metres per second; zero for a surface at rest. */
    readonly velocity: IAutoMovieVector3;
  }
}
