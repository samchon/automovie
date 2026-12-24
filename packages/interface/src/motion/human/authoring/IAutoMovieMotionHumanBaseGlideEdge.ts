import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";

/**
 * A glide carved on the runners' edges: an ice-skating arc or a carved ski
 * turn. The path's curvature chooses the inside edge.
 *
 * @template Instant The instants the phases name.
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseGlideEdge<
  Instant extends string = string,
> extends IAutoMovieMotionHumanBase.IGlideTravel<Instant> {
  /** The variant's tag. */
  type: "edge";

  /** The foot that carries the body; both when absent. */
  on?: "left" | "right";
}
