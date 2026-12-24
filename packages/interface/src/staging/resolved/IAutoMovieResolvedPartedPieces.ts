import type { IAutoMovieStagedCurve } from "../compiled/IAutoMovieStagedCurve";

/** The curves of a link that has come off its body. What hangs on it goes with it. */
export interface IAutoMovieResolvedPartedPieces {
  /** Number of the link in the rig. Its joint keeps its last values and places nothing. */
  readonly link: number;

  /**
   * Its place in the world. The first time of the curve is the second from which on it is
   * off, or the begin of the pieces where it was off before.
   */
  readonly place: IAutoMovieStagedCurve;

  /** Its attitude in the world, over the same seconds. */
  readonly attitude: IAutoMovieStagedCurve;
}
