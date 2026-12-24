import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * How a bearing part moves over its surface while it bears.
 *
 * - `roll`: the part turns without slipping, so the touching point runs over
 *   both surfaces at one speed: a back rolling from the shoulders to the seat,
 *   a foot rolling from heel to toe.
 * - `glide`: the same part of the body slides over the surface: a hand along a
 *   rail, a sole over ice.
 *
 * The distance follows from the postures and the other supports. A part that
 * neither rolls nor glides stays where it landed.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanContactTravel {
  /** Whether the part turns over the surface or slides on it. */
  type: "roll" | "glide";

  /**
   * The line the contact runs along, a nonzero direction in the target's frame.
   * Its part along the surface normal is ignored. The contact may run either
   * way. It may run in every direction of the surface when absent.
   */
  axis?: IAutoMovieVector3;
}
