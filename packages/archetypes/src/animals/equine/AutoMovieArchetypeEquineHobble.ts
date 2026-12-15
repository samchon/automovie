import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { rideEquineHobbleArchetype } from "../../internal/equine-equipment/rideEquineHobbleArchetype";

/**
 * A fore hobble (`AutoMovieArchetypeHobble`) worn by a moving equid: at each
 * film second each cuff closes round its foreleg's cannon a little above the
 * fetlock, along the cannon's own axis, and the strap is laid between the
 * cuffs' inner sides.
 *
 * The cuffs are posed in world coordinates from the equid's sample, so the
 * strap's drawn length is the distance the forelegs hold the cuffs apart; read
 * with `AutoMovieArchetype.span("strap")`.
 */
export namespace AutoMovieArchetypeEquineHobble {
  /**
   * How far above the fetlock a cuff's middle sits, metres: authored, a cuff's
   * width above the joint so it closes round the cannon.
   */
  export const ABOVE: number = 0.05;

  /**
   * The hobble's ride on an equid's ride.
   *
   * @param hobble The hobble.
   * @param ride The equid's ride.
   * @returns The hobble's ride.
   */
  export function ride<Id extends string, D extends string>(
    hobble: AutoMovieArchetype<never, never>,
    ride: AutoMovieArchetypeRide.IRide<Id, D>,
  ): AutoMovieArchetypeRide.IRide<never, never> {
    return rideEquineHobbleArchetype<Id, D>(hobble, ride);
  }
}
