import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameDerived,
} from "@automovie/interface";

/** A frame of another movement than the played one, with the time in which it is read. */
export interface IBaseRead {
  /** The frame, whose rule is `base`. */
  readonly frame: IAutoMovieResolvedFrameDerived;

  /** From the first second at which something reads it to the last one. */
  readonly interval: IAutoMovieMotionInterval;

  /** Actual query seconds, before adjacent intervals are joined for fitting. */
  readonly anchors: readonly number[];

  /** Place in the staging of the first that reads it. */
  readonly segments: readonly (string | number)[];

  /** Least errors of a speed that the statements state which read it, as far as one asks for a speed. */
  readonly speeds: IBaseRead.ISpeeds;
}
export namespace IBaseRead {
  /** Greatest errors of a speed. */
  export interface ISpeeds {
    /** Metres per second. Absent, no speed is asked for. */
    readonly linear?: number;

    /** Degrees per second. Absent, no turning speed is asked for. */
    readonly angular?: number;
  }
}
