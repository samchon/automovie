import type { IAutoMovieStagingValue } from "../IAutoMovieStagingValue";
import type { AutoMovieStagingRank } from "../term/AutoMovieStagingRank";

/**
 * Coordinate values over local seconds. Owned coordinates follow keyed wishes. The others
 * add their changes over the interval and yield to other wishes and contacts.
 */
export interface IAutoMovieStagingTracks {
  /** Body that owns the coordinates. */
  readonly body: string;
  /** Id of the instant in this group from which seconds are counted. */
  readonly from: string;
  /** Id for the planned end in this group, independent of cancellation. */
  readonly end: string;
  /** Id of the child group whose interval limits the tracks. */
  readonly into: string;
  /** The id of each track is this prefix and its zero-based ordinal. */
  readonly prefix: string;
  /** Rank of the keyed wishes. Absent, the ordinary rank of each. */
  readonly rank?: AutoMovieStagingRank;
  /** Seconds over which additions grow and fade at the ends of the interval. */
  readonly ramp: number;
  /** The common input and its maps to coordinates. */
  readonly source: IAutoMovieStagingTracks.ISamples | IAutoMovieStagingTracks.IIntervals;
}

export namespace IAutoMovieStagingTracks {
  /** One coordinate in the unit of its joint or channel. */
  export interface IChange extends Pick<IAutoMovieStagingValue, "of" | "axis"> {
    readonly value: number;
  }

  /** A scalar over time. The last sample ends the interval. */
  export interface ISamples {
    readonly type: "samples";
    /** Local seconds in increasing order and the scalar there, linear between samples. */
    readonly samples: readonly [ISample, ...ISample[]];
    /** One track per table, in the order stated. */
    readonly reads: readonly [IRead, ...IRead[]];
  }
  export interface ISample {
    readonly second: number;
    readonly number: number;
  }
  export interface IRead extends Pick<IAutoMovieStagingValue, "of" | "axis"> {
    readonly owned: boolean;
    /** Rows in increasing scalar order. Linear between rows, constant outside them. */
    readonly rows: readonly [IRow, ...IRow[]];
  }
  export interface IRow {
    readonly number: number;
    readonly value: number;
  }

  /**
   * Named changes over successive intervals. Tracks follow the order of the owned
   * coordinates, then those first named in the changes. The first value of a repeated
   * coordinate in a list counts.
   */
  export interface IIntervals {
    readonly type: "intervals";
    /** Rest values of the owned coordinates. An empty list makes every change additive. */
    readonly owns: readonly IChange[];
    /** Coordinate offsets by name. An omitted coordinate has zero offset. */
    readonly shapes: Readonly<Record<string, readonly IChange[]>>;
    /** Non-overlapping intervals in chronological order. */
    readonly cues: readonly [ICue, ...ICue[]];
    /**
     * Positive seconds of transition centered at each boundary. A shorter interval reaches
     * its value at the midpoint. A longer gap reaches rest. The last transition ends half
     * this duration after the last interval.
     */
    readonly change: number;
  }
  export interface ICue {
    /** Name in the map of changes. */
    readonly shape: string;
    /** Local seconds of the start and end. */
    readonly begin: number;
    readonly end: number;
    /** Fraction of the offsets in [0, 1]. Absent, one. */
    readonly share?: number;
  }
}
