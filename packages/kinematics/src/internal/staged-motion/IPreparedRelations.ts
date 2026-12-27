import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** The relations of a staging at its seconds, before a motion gives their curves a number. */
export interface IPreparedRelations {
  /** Numbers of the statements whose share is a curve of which no key ever comes. */
  readonly never: ReadonlySet<number>;

  /** Number of each statement among the relations, -1 for others. */
  readonly numbers: Int32Array;

  /** The relations in the order of the staging. */
  readonly written: readonly {
    /** Number of the statement. */
    readonly statement: number;

    /** Its seconds inside the motion. */
    readonly interval: IAutoMovieMotionInterval;

    /** The share of its first frame, or `null` where that leads alone all the time. */
    readonly lead: IAutoMovieStagedCurve | null;
  }[];
}
