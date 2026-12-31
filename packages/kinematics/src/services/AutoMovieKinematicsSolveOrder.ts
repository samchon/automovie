import type {
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { prepareOrder } from "../internal/solve-order/prepareOrder";
import type { AutoMovieKinematicsMotionDemand } from "./AutoMovieKinematicsMotionDemand";

/** Decide what is solved together and what comes first. */
export namespace AutoMovieKinematicsSolveOrder {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** What reads what. */
    readonly reads: IAutoMovieResolvedReads;

    /**
     * Numbers of all statements that hold at the moment, also of those that read
     * nothing open, because who leads follows from all relations together. No other
     * one is looked at.
     */
    readonly active: Int32Array;

    /**
     * Roots and coordinates that may move, or `null` for all that the statements
     * let move. What is not in the list is known and joins nothing. A root that
     * the movement of its mass has placed is left out, and the chains behind it
     * then fall apart by themselves.
     */
    readonly open: readonly IAutoMovieResolvedPart.IUnknown[] | null;

    /**
     * Numbers of relations that may not carry a body without a solve. A caller
     * asks again with one here when it has to share what is missing.
     */
    readonly rows: Int32Array;

    /**
     * What is read of the movement, in the numbers of this staging. Absent, everything is.
     *
     * A goal on which nothing read depends, that is not required and that lets only bodies
     * move of which nothing is read is not solved. It counts as if it were not active.
     */
    readonly demand?: AutoMovieKinematicsMotionDemand.IDemand;
  }

  /**
   * Split the active statements into parts and order them.
   *
   * The order follows from what each statement reads and from who leads whom.
   * Nobody states it. Statements that depend on each other in a ring are one part
   * and are solved together, so two bodies that wait for each other at one moment
   * are one solve and nobody is first. Parts without a common unknown are apart,
   * so they can be computed at the same time and kept apart in a record.
   *
   * A body that one relation holds in every direction leaves the solve: its place
   * is that of its holder times a fixed transform, and whoever reads it reads the
   * way to the holder.
   *
   * Every active statement belongs to exactly one part or to none that is solved,
   * and every unknown to at most one part. Among parts that could stand in either
   * order the one with the smaller statement comes first, so equal input gives
   * equal output. A ring is no failure.
   *
   * It is a question of names and joints alone and is asked once for each set of
   * active statements, not for each second. The cost grows with the statements
   * times what they read.
   */
  export function order(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieResolvedOrder> {
    return {
      success: true,
      value: prepareOrder(props.staging, props.reads, false)(props),
    };
  }
}
