import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A part that hangs until a sliding one reaches it and then goes along with it, as
 * a blind's slat is picked up by the stack that rises below it, or a telescope's
 * next section is drawn out by the one before it.
 *
 * Both joints slide in the same direction and neither rides the other. The follower stays at rest until the
 * leader's point is `gap` from its own, measured along that direction, then keeps
 * that distance.
 *
 * In a chain, each member follows the one beside it. The joint at either end
 * states its `travel` and the compiled model works out every other one: a last
 * slat that stops under its head rail also stops the bar that lifts the stack.
 *
 * @example
 *   // The second slat lies 4 mm above the first once the stack has reached it.
 *   const coupling: IAutoMovieModelCouplingPickup = {
 *     type: "pickup",
 *     id: "secondSlat",
 *     leader: { of: "slatLift0" },
 *     follower: { of: "slatLift1" },
 *     point: { part: "slat-0" },
 *     against: { part: "slat-1" },
 *     gap: 0.004,
 *   };
 */
export interface IAutoMovieModelCouplingPickup {
  /** The variant. */
  readonly type: "pickup";

  /** Id among the couplings. */
  readonly id: string;

  /** The joint that leads. */
  readonly leader: IAutoMovieRigCoordinate;

  /** The joint that follows. */
  readonly follower: IAutoMovieRigCoordinate;

  /** The point that arrives, on a part the leader moves. */
  readonly point: IAutoMovieModelAnchor;

  /** The point it arrives at, on a part the follower moves. */
  readonly against: IAutoMovieModelAnchor;

  /**
   * Distance left between the two points along the slide, metres; 0 when absent.
   *
   * @minimum 0
   */
  readonly gap?: number;

  /** As `IAutoMovieRigCouplingTable.holds`. */
  readonly holds?: true;
}
