import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Read a written motion at any second. */
export namespace AutoMovieKinematicsMotionPlaying {
  /** What is asked. */
  export interface IProps {
    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;

    /**
     * Numbers of the bodies that are read. Their holders are computed with them.
     * A body that is not chosen is `absent`. Absent, all bodies are read.
     */
    readonly bodies?: Int32Array;
  }

  /** One reading. */
  export interface IRead {
    /** The second. */
    readonly second: number;

    /** From which side a change at this second is read. Absent, from the right. */
    readonly side?: AutoMovieCompilerSide;

    /** Whether velocities and rates are computed too. Absent, not. */
    readonly rates?: boolean;
  }

  /**
   * Prepare a reader that gives the state of every body at a second.
   *
   * The state follows from the second alone: seconds can be read in any order,
   * twice or not at all, and give the same state to the last bit on one machine.
   * It evaluates
   * polynomials and multiplies frames along the links. It solves nothing, tests
   * nothing and stores no state between two readings.
   *
   * A second before the begin gives the begin, and one after the end gives the
   * end from the left. A body outside its existence is `absent`. An array that a
   * reading returns belongs to the caller and is never written again.
   *
   * The preparation checks that every number points to an existing earlier member
   * and refuses a motion that does not fit together, such as a damaged file. The
   * cost of a reading grows with the links, and not with the length of the motion
   * except for one search in the times of each curve.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieCompilerReader<IRead, IAutoMovieStagedSample>> {
    // @todo Evaluate the curves, place the bodies in their
    // stored order and fill the frames of all links. Playback, film, render and
    // the judge all read bodies through it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMotionPlaying.prepare", props);
  }
}
