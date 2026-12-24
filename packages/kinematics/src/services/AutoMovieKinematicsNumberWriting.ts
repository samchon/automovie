import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { writeKeys } from "../internal/motion-addition/writeKeys";

/** Write a number that a declaration states over time as a curve. */
export namespace AutoMovieKinematicsNumberWriting {
  /** What is asked. */
  export interface IProps {
    /** The number, or its keys, after their terms were read. */
    readonly scalar: number | IKeyed;

    /**
     * The second of each key, not a number for one that never comes. Empty for a number
     * without keys.
     */
    readonly seconds: readonly number[];

    /** Seconds over which it is written. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** A number that is given at some seconds. */
  export interface IKeyed {
    /** The keys. */
    readonly keys: readonly IKey[];
  }

  /** One given value. */
  export interface IKey {
    /** The value. */
    readonly value: number;

    /** Its rate per second. Absent or `null`, the one that the keys beside it give. */
    readonly rate?: number | null;
  }

  /**
   * Write the number over the interval, exactly.
   *
   * It keeps its first value before its first key and its last value after the last one.
   * A key without a rate takes one with which no piece leaves the values at its ends. Of
   * two keys at one second the later in the list counts, and a key that never comes
   * counts nothing.
   *
   * The answer is `null` when no key ever comes, so that nothing states the number. The
   * cost grows with the keys.
   */
  export function write(
    { scalar, seconds, interval }: IProps,
  ): IAutoMovieStagedCurve | null {
    return writeKeys(scalar, seconds, interval.start, interval.end);
  }
}
