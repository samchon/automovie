import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanScheduledInstantReference } from "../../human/templates/interaction/IAutoMovieMotionHumanScheduledInstantReference";

/**
 * Require bodies that pass one another to keep their distance on the floor:
 * riders, carriages and walkers, and the set pieces they go round.
 *
 * Each body is a footprint carried by its root's position and heading. Two of
 * them hold when the distance between their outlines, less both radii, is at
 * least the larger of their two margins. Every pair of movers is judged, and
 * every mover against every fixed body; two fixed bodies are not.
 */
export interface IAutoMovieMotionConditionClear {
  /** The condition on a passage. */
  readonly type: "clear";

  /**
   * The moving bodies.
   *
   * @minItems 1
   */
  readonly movers: readonly IAutoMovieMotionConditionClear.IMover[];

  /** The bodies that stand still; none when absent. */
  readonly fixed?: readonly IAutoMovieMotionConditionClear.IFixed[];

  /**
   * The first instant judged: a film second, or an event of an action or cue
   * track. Film second 0 when absent.
   */
  readonly from?: number | IAutoMovieMotionHumanScheduledInstantReference;

  /** The last instant judged, after `from`; the last mover's end when absent. */
  readonly to?: number | IAutoMovieMotionHumanScheduledInstantReference;
}

/** Bodies of {@link IAutoMovieMotionConditionClear}. */
export namespace IAutoMovieMotionConditionClear {
  /** A floor footprint: the convex hull of an outline, grown by a radius. */
  export interface IFootprint {
    /**
     * The outline's points, metres; their heights are not read.
     *
     * @minItems 1
     */
    readonly outline: readonly IAutoMovieVector3[];

    /**
     * Metres it grows by on every side: a disc's radius about one point, a
     * capsule's about two.
     *
     * @minimum 0
     */
    readonly radius: number;
  }

  /** A body that moves. */
  export interface IMover {
    /** Its subject, unique among the movers and fixed bodies. */
    readonly subject: string;

    /**
     * Its footprint in its root's frame, +X to its left and +Z ahead. When
     * absent, the rectangle along those axes that holds every posed extent of
     * the body and of whatever it carries, over the whole interval.
     */
    readonly footprint?: IFootprint;

    /**
     * Metres it keeps from every other body.
     *
     * @minimum 0
     */
    readonly margin: number;
  }

  /** A body that stands still. */
  export interface IFixed {
    /** Its name in the verdict, unique among the movers and fixed bodies. */
    readonly subject: string;

    /** Its footprint in the world. */
    readonly footprint: IFootprint;

    /**
     * Metres it keeps from every mover.
     *
     * @minimum 0
     */
    readonly margin: number;
  }
}
