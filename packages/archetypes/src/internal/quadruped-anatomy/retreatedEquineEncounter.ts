import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeEquineEncounterCue } from "../../animals/equine/AutoMovieArchetypeEquineEncounterCue";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";

/**
 * A ride followed by its retreat from the retreat's start second.
 */
export function retreatedEquineEncounter<Id extends string, D extends string>(
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
  retreat: AutoMovieArchetypeEquineEncounterCue.IRetreat<Id, D> | undefined,
): AutoMovieArchetypeRide.IRide<Id, D> {
  if (retreat === undefined) return ride;
  const after: AutoMovieArchetypeEquineEncounterCue.IRetreat<Id, D> = retreat;
  function at(t: number): AutoMovieArchetypeRide.ISample<Id, D> {
    return t < after.from ? ride.at(t) : after.ride.at(t - after.from);
  }
  return {
    plan: ride.plan,
    duration: retreat.from + retreat.ride.duration,
    instants: [
      ...ride.instants.filter(
        (instant: AutoMovieArchetypeRide.IRideInstant): boolean =>
          instant.time < retreat.from,
      ),
      ...retreat.ride.instants.map(
        (
          instant: AutoMovieArchetypeRide.IRideInstant,
        ): AutoMovieArchetypeRide.IRideInstant => ({
          ...instant,
          time: instant.time + retreat.from,
        }),
      ),
    ],
    at,
    frame: (id: Id, t: number): IAutoMovieTransform => {
      const sample: AutoMovieArchetypeRide.ISample<Id, D> = at(t);
      return AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance(id).frame,
      );
    },
  };
}
