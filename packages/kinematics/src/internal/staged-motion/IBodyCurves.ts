import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * What one body does while one thing holds it, written or still being solved. Its interval
 * is the time in which that holds, and a curve may be longer.
 */
export interface IBodyCurves extends IAutoMovieResolvedPieces {
  /** The root's place in the axes of what holds it. */
  readonly place: IAutoMovieStagedCurve;

  /** The root's attitude in the axes of what holds it. */
  readonly attitude: IAutoMovieStagedCurve;

  /** Number of the body that holds it, or -1 for the world. */
  readonly carrier: number;

  /** Number of the link of that body, or -1 for the world. */
  readonly link: number;
}
