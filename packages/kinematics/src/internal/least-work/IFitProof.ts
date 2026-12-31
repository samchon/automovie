import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** What bounds a movement between the seconds at which a fit reads it. */
export interface IFitProof {
  /**
   * Greatest miss of one piece that has the value and the rate of the movement at both ends, or `Infinity` where
   * only a shorter one has a bound.
   *
   * Absent, the miss follows from `rates`. A movement that is stated by an equation has it at once: what the piece
   * leaves of the equation is known from the piece itself. The number may be told only as far as `most`, and what
   * is greater says no more than that the piece is not proved.
   */
  readonly miss?: (piece: IAutoMovieStagedCurve, most: number) => number;

  /**
   * Greatest length of the numbers of the movement and of their first to fourth rate over a part
   * without a knot.
   *
   * An entry is `Infinity` where no bound exists over this part and a shorter one can have it, such as
   * beside a corner. `null` tells that no part has one which begins at `start`.
   */
  readonly rates: (start: number, end: number) => Float64Array | null;

  /** Receives once the hull of all pieces that were compared at single seconds and have no proof. */
  readonly open: (start: number, end: number) => void;
}
