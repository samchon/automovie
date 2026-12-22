import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A part that hangs until a sliding one reaches it and then goes along with it, as
 * a blind's slat is picked up by the stack that rises below it, or a telescope's
 * next section is drawn out by the one before it.
 *
 * Both joints slide in the same direction and neither rides the other. This one stays at rest until the
 * leader's point is `gap` from its own, measured along that direction, then keeps
 * that distance.
 *
 * In a chain, each member follows the one beside it. The joint at either end
 * states its `travel` and the compiled model works out every other one: a last
 * slat that stops under its head rail also stops the bar that lifts the stack.
 *
 * @example
 *   // The second slat lies 4 mm above the first once the stack has reached it.
 *   const follows: IAutoMovieModelCouplingPickup = {
 *     type: "pickup",
 *     id: "slatLift0",
 *     point: { part: "slat-0" },
 *     against: { part: "slat-1" },
 *     gap: 0.004,
 *   };
 */
export interface IAutoMovieModelCouplingPickup {
  /** Discriminator. */
  type: "pickup";

  /** The id of the sliding joint that reaches it. */
  id: string;

  /** The point that arrives, on a part the leader moves. */
  point: IAutoMovieModelAnchor;

  /** The point it arrives at, on a part this joint moves. */
  against: IAutoMovieModelAnchor;

  /**
   * Distance left between the two points along the slide, metres; 0 when absent.
   *
   * @minimum 0
   */
  gap?: number;
}
