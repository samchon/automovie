import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { orderValues } from "../internal/solve-order/orderValues";

/** Order the values that one moment keeps for another. */
export namespace AutoMovieKinematicsValueOrder {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** What reads what. */
    readonly reads: IAutoMovieResolvedReads;
  }

  /** One moment at which something is read for later use. */
  export interface IStep {
    /** Number of the moment. */
    readonly moment: number;

    /** Numbers of the statements that count while it is computed. */
    readonly statements: Int32Array;

    /** Where the values go. */
    readonly for: readonly IUse[];
  }

  /** One value of one statement. */
  export interface IUse {
    /** Number of the statement. */
    readonly statement: number;

    /** Number of the value among those that the statement reads. */
    readonly value: number;
  }

  /**
   * Tell which moments have to be known before others can be solved.
   *
   * A frame that stays where it was, or a direction that keeps the value it had,
   * needs the pose of its moment first. A step stands behind every step whose
   * values it needs, and among free ones the earlier moment comes first.
   *
   * Of values that need each other in a ring none can be found first. The ring is
   * opened at the statement that stands last in the text: it does not count while the
   * value that asked for it is found. The steps stand beside a finding `conflict`
   * that names every statement of the ring and what was left out. Bodies that wait for
   * each other at one moment are no such ring, because they are solved together.
   *
   * It needs no pose. The cost grows with the kept values.
   */
  export function order(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IStep[], readonly IStep[]> {
    return orderValues(props);
  }
}
