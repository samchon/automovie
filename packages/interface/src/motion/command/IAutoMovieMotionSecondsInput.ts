/** A time value supplied at binding time. */
export interface IAutoMovieMotionSecondsInput {
  /** The input category. */
  readonly type: "seconds";

  /** Name in the binding environment. */
  readonly name: string;

  /** Interpret on the declared parameter clock. Place local instants once. */
  readonly value: number;
}
