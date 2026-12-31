import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedBody,
  IAutoMovieStagedEvent,
  IAutoMovieStagedLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { draftStagedMotion } from "../internal/staged-motion/draftStagedMotion";
import { writeStagedMotion } from "../internal/staged-motion/writeStagedMotion";

/** Put everything that was found into the form that is played. */
export namespace AutoMovieKinematicsMotionWriting {
  /** What is asked. */
  export interface IProps {
    /** Changing ties in body order, when any exist. */
    readonly ties?: readonly (readonly IAutoMovieStagedBody.ITieChange[])[];

    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /**
     * The movement of every body as it is played, with its corrections folded in.
     * Together the entries of one body cover the time in which it exists.
     */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Stored states of loose parts, by body. */
    readonly loose: readonly ILoose[];

    /**
     * Impacts, in order of time. Begins and ends of relations and changes of
     * bodies follow from the schedule and are written here without being stated.
     */
    readonly events: readonly IAutoMovieStagedEvent[];

    /**
     * Closed loops of joints that let go for good, by body, in order of time. Absent, none
     * does.
     */
    readonly opened?: readonly IOpened[];

    /**
     * The bodies that the movement places elsewhere at their first second than they are stated
     * to start. Absent, there are none.
     */
    readonly starts?: readonly IStart[];

    /**
     * Second at which the written motion ends, for one that is judged before what follows
     * is known. Absent, the end of the staging.
     */
    readonly end?: number;
  }

  /** A closed loop of joints of one body that lets go. */
  export interface IOpened extends IAutoMovieStagedBody.IOpened {
    /** Number of the body. */
    readonly body: number;
  }

  /** The stated start of one body. */
  export interface IStart extends IAutoMovieStagedBody.IStart {
    /** Number of the body. */
    readonly body: number;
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
   * The motion is given whatever is wrong with the request, and each fault is told
   * beside it. In a gap a body stays where it was last. Of two movements at one time the one
   * that begins first counts. In a ring of bodies that hold each other the last one is
   * placed in the world. What names nothing is left out, and a jump that no event explains
   * is played as it is.
   *
   * The digest covers everything that a player reads, so equal motions have equal digests.
   * The cost grows with the size of the curves.
   */
  export function write(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> {
    return writeStagedMotion(props);
  }

  /**
   * Write a movement that is read once more while it is solved, and that nobody keeps.
   *
   * Its curves, placements, relations and seconds are those of {@link write}. It has no
   * digest and no groups, its events tell no place and no normal, and neither its form nor its
   * jumps are tested. The movement that is given out goes through {@link write}, which tells all of
   * that once.
   */
  export function draft(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> {
    return draftStagedMotion(props);
  }
}
