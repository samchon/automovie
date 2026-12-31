import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { placeContacts } from "../internal/contact-placing/placeContacts";

/** Choose the values that relations keep for their whole time. */
export namespace AutoMovieKinematicsContactPlacing {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /**
     * The movement of the bodies that carry the ends: their ways, their bases or
     * the movement of their mass. A body without an entry stands where it begins.
     */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** A step can supply its closed set of contacts, including neighbours and continuations. */
    readonly relations?: readonly number[];
  }

  /** What one relation keeps. */
  export interface IPlace {
    /** Number of the statement. */
    readonly statement: number;

    /**
     * The values of the six directions from `a` to `b`: x, y and z in metres,
     * then the three turns in degrees. Not a number where a direction is not
     * chosen here.
     */
    readonly values: Float64Array;

    /** Second whose place on the way decided them. */
    readonly at: number;

    /** Metres from the place that would rest to the one that was chosen. */
    readonly moved: number;

    /** What moved it, or `null` when nothing did or the surface alone. */
    readonly by: IAutoMovieStagingOpponent | null;
  }

  /**
   * Choose the value of every direction that rests, once for its interval.
   *
   * The choice is the place at which the end would rest under its carrier in the
   * middle of the interval, brought onto the surface that it meets and into what
   * the chain can reach at the begin and at the end. A base that moves the end
   * near that surface decides instead of the rest place. A place that lies beyond the
   * border of the surface is moved by the least distance. A stated moment is compared in
   * place of the middle. Of two ends that meet, the second stands on the first.
   *
   * Two things do not stand at one place of a surface at a time. The statement that comes
   * first keeps its place, as does one with a stated place and one in which a body
   * begins, and the other goes beside it by the least distance that keeps both outlines
   * apart. Where its chain reaches no free place, both stand on each other, with a
   * `conflict`. What one chain carries does not give way to itself.
   *
   * So a contact stands still from its begin to its end, and the steps follow
   * from the way, from the times and from the rig. No length of a step is stated
   * anywhere. Every relation that rests gets its values. A frame without a rest place keeps
   * the place that the movement gives it, with a `missing` warning. Where no place on the
   * surface lies within reach, the one that is missed the least is given, and `missed` tells
   * the distance.
   *
   * The cost grows with the relations that rest, and with the others on the same surface at
   * the same time.
   */
  export function place(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IPlace[], readonly IPlace[]> {
    return placeContacts(props);
  }
}
