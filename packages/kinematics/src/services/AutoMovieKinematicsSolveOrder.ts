import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Decide what is solved together and what comes first. */
export namespace AutoMovieKinematicsSolveOrder {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** Numbers of the statements that count at this moment. */
    readonly active: Int32Array;

    /**
     * How far a part may be split.
     *
     * - `whole`: everything that depends on each other is one part.
     * - `carriers`: a root or carrier comes first and each chain behind it is a
     *   part of its own, where a chain's end alone ties it to the rest.
     */
    readonly form: "whole" | "carriers";
  }

  /** The parts, and the bodies whose masses move together. */
  export interface IOrder {
    /** The parts. Each stands behind the parts whose results it takes. */
    readonly parts: readonly IAutoMovieResolvedPart[];

    /**
     * Numbers of the bodies whose common mass one movement carries, one list for
     * each group. A body whose root is decided otherwise is in none.
     */
    readonly masses: readonly Int32Array[];
  }

  /**
   * Split the active statements into parts and order them.
   *
   * The order follows from what each statement reads and from who leads whom.
   * Nobody states it. Statements that depend on each other in a ring are one
   * part and are solved together. Parts without a common unknown are apart, so
   * they can be computed at the same time and kept apart in a record.
   *
   * Every active statement belongs to exactly one part, and every unknown to at
   * most one. Among parts that could stand in either order the one with the
   * smaller statement comes first, so equal input gives equal output.
   *
   * It is a question of names and joints alone and is asked once for each set of
   * active statements, not for each second. The cost grows with the statements
   * times what they read.
   */
  export function order(props: IProps): IAutoMovieStagingResult<IOrder> {
    // @todo Build the graph of who reads what, join each ring into one part and
    // order the rest. The solve of a pose needs it, and a record of one part
    // stays valid when another part changes.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsSolveOrder.order", props);
  }
}
