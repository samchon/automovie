import type { IAutoMovieStagingTracks } from "./IAutoMovieStagingTracks";

/**
 * Named changes over successive intervals. Tracks follow the order of the owned
 * coordinates, then those first named in the changes. The first value of a repeated
 * coordinate in a list counts.
 */
export interface IAutoMovieStagingIntervalTracks {
  readonly type: "intervals";
  /** Rest values of the owned coordinates. An empty list makes every change additive. */
  readonly owns: readonly IAutoMovieStagingTracks.IChange[];
  /** Coordinate offsets by name. An omitted coordinate has zero offset. */
  readonly shapes: Readonly<Record<string, readonly IAutoMovieStagingTracks.IChange[]>>;
  /** Non-overlapping intervals in chronological order. */
  readonly cues: readonly [IAutoMovieStagingTracks.ICue, ...IAutoMovieStagingTracks.ICue[]];
  /**
   * Positive seconds of transition centered at each boundary. A shorter interval reaches
   * its value at the midpoint. A longer gap reaches rest. The last transition ends half
   * this duration after the last interval.
   */
  readonly change: number;
}
