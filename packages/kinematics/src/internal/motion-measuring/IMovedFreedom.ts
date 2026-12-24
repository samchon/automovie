import type { IAutoMovieVector3 } from "@automovie/interface";

/** The direction in which one coordinate moves what hangs on it, in the world. */
export interface IMovedFreedom {
  /** Whether it slides. It turns otherwise. */
  readonly slides: boolean;

  /** Velocity along it, or turning speed about it, for one metre or radian per second of the coordinate. */
  readonly axis: IAutoMovieVector3;

  /** A point of the axis about which it turns. */
  readonly point: IAutoMovieVector3;

  /** Its rate, metres or radians per second. */
  readonly rate: number;
}
