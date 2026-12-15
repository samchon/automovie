import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { layerEquineSpanishWalkArchetype } from "../../internal/equine-body-placement/layerEquineSpanishWalkArchetype";

/**
 * The Spanish walk, a layer over an equid's walk: each forelimb, while it
 * swings, is carried straight up and forward from the shoulder and set down on
 * the footprint the walk gives it.
 *
 * The walk's own stride, footfalls and stance limbs are kept exactly. A fore
 * limb whose displayed sole is off the floor is in its swing; its progress
 * through the swing is the hoof's displayed forward travel in the world between
 * its previous and next footprints, prepared from the walk's named landings
 * (`leftForeOn`, `rightForeOn`). On the same half-sine share the cannon
 * and pastern turn about the carpus into the forearm's line, and the whole limb
 * turns forward about the shoulder joint by up to `RAISE`, so it rises extended
 * and comes back to the walk's own path at lift-off and landing. The peak swing
 * is authored.
 */
export namespace AutoMovieArchetypeEquineSpanishWalk {
  /**
   * Layer the Spanish walk over a walk.
   *
   * @param ride The equid's walking ride.
   * @returns The layered ride.
   */
  export function layer<Id extends string, D extends string>(
    ride: AutoMovieArchetypeRide.IRide<Id, D>,
  ): AutoMovieArchetypeRide.IRide<Id, D> {
    return layerEquineSpanishWalkArchetype<Id, D>(ride);
  }
}
