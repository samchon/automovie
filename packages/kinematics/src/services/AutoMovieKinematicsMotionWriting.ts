import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedMass,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedEvent,
  IAutoMovieStagedLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Put everything that was found into the form that is played. */
export namespace AutoMovieKinematicsMotionWriting {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /**
     * The movement of every body: a base with its additions, or solved curves.
     * Together the entries of one body cover the time in which it exists.
     */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Corrections that lie on them. Those of one body never overlap. */
    readonly corrections: readonly IAutoMovieResolvedPieces[];

    /** The movements of the common masses, whose loads the relations report. */
    readonly masses: readonly IAutoMovieResolvedMass[];

    /** Stored states of loose parts, by body. */
    readonly loose: readonly ILoose[];

    /** What happened at single moments, in order of time. */
    readonly events: readonly IAutoMovieStagedEvent[];
  }

  /** The loose parts of one body. */
  export interface ILoose {
    /** Number of the body. */
    readonly body: number;

    /** Their stored states. */
    readonly parts: readonly IAutoMovieStagedLoose[];
  }

  /**
   * Write a motion as curves, placements and events.
   *
   * It changes no value. A correction stays apart from the curve that it lies
   * on, so a reader can tell the base from what was added to it. A held body is
   * placed by its holder in every interval in which one relation gives it its
   * place, and in the world otherwise. Curves that are equal are stored once.
   *
   * It refuses a gap in the time of a body, two placements at one time, and a
   * holder that would have to be placed after what it holds. The digest covers
   * everything that a player reads, so equal motions have equal digests. The
   * cost grows with the size of the curves.
   */
  export function write(props: IProps): IAutoMovieStagingResult<IAutoMovieStagedMotion> {
    // @todo Number the curves, order the bodies by who holds whom in each
    // interval and write relations, events and instants. It is the only form
    // that a player, a store and a judge read.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMotionWriting.write", props);
  }
}
