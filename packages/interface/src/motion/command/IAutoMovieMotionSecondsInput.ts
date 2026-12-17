/** A film instant supplied at binding time. */
export interface IAutoMovieMotionSecondsInput {
  /** The input category. */
  readonly type: "seconds";

  /** Name in the binding environment. */
  readonly name: string;

  /** Time in seconds on the film clock. */
  readonly value: number;
}
