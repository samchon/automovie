import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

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
  export function order(props: IProps): IAutoMovieStagingResult<IAutoMovieResolvedOrder> {
    // @todo Find who leads, take out what is carried, build the graph of who reads
    // what, join each ring into one part and order the rest. The solve of a pose
    // needs it, and a record of one part stays valid when another part changes.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsSolveOrder.order", props);
  }
}
