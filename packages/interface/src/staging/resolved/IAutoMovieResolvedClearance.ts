import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/** What is known of the distance between two links over one interval. */
export interface IAutoMovieResolvedClearance {
  /** One link. */
  readonly a: IAutoMovieResolvedClearance.ILink;

  /** The other link. */
  readonly b: IAutoMovieResolvedClearance.ILink;

  /** Number of the statement that asks for the distance, -1 for the shared one. */
  readonly statement: number;

  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /**
   * - `clear`: the distance is kept over the whole interval.
   * - `below`: it was read smaller at `worst`.
   * - `undecided`: neither was shown within the allowed work.
   * - `untested`: something that is needed is missing.
   */
  readonly answer: "clear" | "below" | "undecided" | "untested";

  /** Metres that are asked for, negative for an overlap that is allowed. */
  readonly gap: number;

  /**
   * Metres, or `null` when unknown. For `clear` a distance that the links never fall below, else
   * the least one that was read.
   */
  readonly least: number | null;

  /** The second of the least distance that was read, or `null`. */
  readonly worst: number | null;

  /** What is missing when it was not tested, else `null`. */
  readonly missing: string | null;
}
export namespace IAutoMovieResolvedClearance {
  /** A link of a body. */
  export interface ILink {
    /** Number of the body, -1 for the world. */
    readonly body: number;

    /** Number of the link. */
    readonly link: number;
  }
}
