/** First contact or certified clearance over the whole transition. */
export type IAutoMovieModelSweepSample =
  | IAutoMovieModelSweepSample.IClear
  | IAutoMovieModelSweepSample.IContact;

export namespace IAutoMovieModelSweepSample {
  /** Every moving part clears every obstacle. */
  export interface IClear {
    readonly type: "sweep";
    readonly phase: null;
    readonly part: null;
  }

  /** First moving part to touch an obstacle, breaking ties in model order. */
  export interface IContact {
    readonly type: "sweep";
    /**
     * Contact fraction including both endpoints.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly phase: number;
    readonly part: string;
  }
}
