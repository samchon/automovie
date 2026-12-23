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
     * The movement of every body as it is played, with its corrections folded in.
     * Together the entries of one body cover the time in which it exists.
     */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** The movements of the common masses, whose loads the relations report. */
    readonly masses: readonly IAutoMovieResolvedMass[];

    /** Stored states of loose parts, by body. */
    readonly loose: readonly ILoose[];

    /**
     * Impacts, in order of time. Begins and ends of relations and changes of
     * bodies follow from the schedule and are written here without being stated.
     */
    readonly events: readonly IAutoMovieStagedEvent[];

    /**
     * Second at which the written motion ends, for one that is judged before what follows
     * is known. Absent, the end of the staging.
     */
    readonly end?: number;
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
   * It changes no value. How far a movement left its base is told by the report,
   * and playback pays nothing for it. A held body is placed by its holder in every
   * interval in which one relation gives it its place, and in the world otherwise.
   * Curves that are equal are stored once. Instants and events are in order of
   * time, and those of one second in order of their ids.
   *
   * A motion that ends earlier has the same values as the whole one up to there, and an
   * instant behind its end has no second.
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
