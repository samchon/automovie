import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** What a relation asks of one of the six numbers between its frames, as far as it leaves none open. */
export interface IAskedDirection {
  /** Place among the six directions. */
  readonly axis: 0 | 1 | 2 | 3 | 4 | 5;

  /** The value at which it stands all the time, metres or degrees, or `null`. */
  readonly still: number | null;

  /** Else its least value over time, or `null` for none. */
  readonly least: IAutoMovieStagedCurve | null;

  /** Else its greatest value. It is the same curve as `least` where the number is held at one that changes. */
  readonly most: IAutoMovieStagedCurve | null;
}
