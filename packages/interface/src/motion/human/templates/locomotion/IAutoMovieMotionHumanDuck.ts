import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanPhases } from "../../timing/IAutoMovieMotionHumanPhases";

/**
 * Contracts of passing the head under an edge (`AutoMovieMotionHumanDuck`).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanDuck {
  /**
   * An edge passed under over an interval: a lintel, a car's roof rail, a branch.
   *
   * @template Instant The instants the clock names.
   */
  export interface IUnder<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /**
     * The edge's frame, read live, so a rolling car carries its rail: the origin
     * on the underside, +Y down from it and +X along the edge.
     */
    edge: IAutoMovieMotionFrameTarget;

    /** The instant the body starts under the edge. */
    start: Instant;

    /** The instant it is clear on the far side. */
    end: Instant;

    /** Metres kept below the edge; the default gap when absent. */
    margin?: number;
  }
}
