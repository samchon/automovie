import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedState,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { prepareMotionReader } from "../internal/staged-motion/prepareMotionReader";
import { readMotionState } from "../internal/staged-motion/readMotionState";
import { wholeMotion } from "../internal/staged-motion/wholeMotion";

/** Read a written motion at any second. */
export namespace AutoMovieKinematicsMotionPlaying {
  /** What is asked. */
  export interface IProps {
    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;

    /**
     * Numbers of the bodies that are read. Their holders are computed with them.
     * A body that is not chosen is `absent`. A number of no body is told and left out.
     * Absent, all bodies are read.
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

    /** Read each body beginning now at its declared start, as for a held frame. */
    readonly stated?: boolean;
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
   * The motion is one that was written here, or that `AutoMovieKinematicsMotionChecking`
   * has accepted when it came out of a file. Its form is not tested again. The
   * cost of a reading grows with the links, and not with the length of the motion
   * except for one search in the times of each curve.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieCompilerReader<IRead, IAutoMovieStagedSample>, IAutoMovieCompilerReader<IRead, IAutoMovieStagedSample>> {
    return prepareMotionReader(props);
  }

  /**
   * Give a motion with all links of its bodies, for whoever names or shows links.
   *
   * A rig is admitted without the links that only follow. Here they stand behind the others with
   * their coordinates, so every number of the motion keeps its meaning, and a reader of the
   * result places them from their leaders. It is the same motion where no rig lacks a link.
   */
  export function whole(
    props: { readonly motion: IAutoMovieStagedMotion },
  ): IAutoMovieStagedMotion {
    return wholeMotion(props.motion);
  }

  /** The moment at which a motion hands on its state. */
  export interface IMoment {
    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;

    /** The second. */
    readonly second: number;

    /** The side from which it is read: the left one gives the state just before an event. */
    readonly side: AutoMovieCompilerSide;
  }

  /**
   * Give everything that another motion needs to go on from one second: places, values
   * and their rates of every body, loose points with their speeds, what carries each
   * root, and what each relation bears.
   *
   * The bodies are those that a reader gives there with rates. The place of a root in
   * its holder and the numbers of a relation are those of their curves, to the last bit.
   * The state names neither the motion nor the second.
   *
   * A second outside the motion gives the state of the nearest end with an error of the
   * kind `range`. The form of the motion is not tested, as in {@link prepare}.
   */
  export function state(
    props: IMoment,
  ): IAutoMovieStagingResult<IAutoMovieStagedState, IAutoMovieStagedState> {
    return readMotionState(props);
  }
}
