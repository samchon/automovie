import type { IAutoMovieSoftBodySurface } from "../soft/IAutoMovieSoftBodySurface";

/** An immutable accepted prefix on one production clock. */
export interface IAutoMovieGarmentHistory {
  /** Unique instance across subjects and layers. */
  readonly subject: string;
  readonly item: string;
  readonly cut: string;
  readonly material: string;
  readonly start: number;
  readonly end: number;
  /**
   * Recorded seconds in increasing order, inside the interval from `start` to `end`. A
   * reader draws the garment in motion from them. Absent when the producer does not
   * state them.
   */
  readonly times?: readonly number[];
  /**
   * Seconds on the displayed pose clock. Outside the accepted prefix returns null.
   * Borrow the returned draw arrays until the next sample. Copy them to
   * retain a snapshot independently of the history.
   */
  readonly sample: (t: number) => IAutoMovieGarmentHistory.IFrame | null;
}

export namespace IAutoMovieGarmentHistory {
  /** One derived draw mesh in world metres, with a separate UV chart per panel. */
  export interface IFrame {
    readonly support: string;
    readonly time: number;
    readonly surface: IAutoMovieSoftBodySurface;
  }
}
