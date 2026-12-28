/** How the coordinates of a wish come to it, with numbers in place of names. */
export interface IApproach {
  /** Number of the moment at which it begins, or `null` when none is stated. */
  readonly from: number | null;

  /** How its time runs. */
  readonly pace: IApproach.IPace;

  /** Share of its time by which it begins before an earlier wish is reached, with a stated begin only where that wish is met at it. */
  readonly overlap: number;

  /** Coordinates that take a time of their own. */
  readonly own: readonly IApproach.IOwn[];
}
export namespace IApproach {
  /** One rise and one fall of the speed. */
  export interface IPace {
    /** Share of the whole movement at which it is fastest. */
    readonly peak: number;

    /** Share of the whole movement at which the wish is met, or `null` when none is stated. */
    readonly passes: number | null;
  }

  /** The time of some coordinates that move together. */
  export interface IOwn {
    /** Number of the body. */
    readonly body: number;

    /** Numbers of its coordinates. */
    readonly coordinates: Int32Array;

    /** Number of the moment from which `later` counts, or `null` for the begin of the approach. */
    readonly from: number | null;

    /** Seconds behind that moment at which it begins. */
    readonly later: number;

    /** How its time runs. */
    readonly pace: IPace;

    /** Movements of stated size beside the main one. */
    readonly beside: readonly IBeside[];
  }

  /** One movement of stated size. */
  export interface IBeside {
    /** Number of the moment at which it begins. */
    readonly from: number;

    /** Number of the moment at which it is over. */
    readonly to: number;

    /** Degrees or metres for each coordinate, in the order of the coordinates. */
    readonly change: Float64Array;

    /** Share of its time at which it is fastest. */
    readonly peak: number;
  }
}
