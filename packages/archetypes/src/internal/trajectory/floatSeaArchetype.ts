import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeSea } from "../../core/AutoMovieArchetypeSea";

/**
 * A ride level on still water, heaved and turned onto the sea's tangent plane
 * at each root sample.
 */
export function floatSeaArchetype<Id extends string, Dimension extends string>(
  ride: AutoMovieArchetypeRide.IRide<Id, Dimension>,
  sea: AutoMovieArchetypeSea.ISea,
): AutoMovieArchetypeRide.IRide<Id, Dimension> {
  function at(
    t: number,
  ): AutoMovieArchetypeRide.ISample<Id, Dimension> {
    const sample: AutoMovieArchetypeRide.ISample<Id, Dimension> =
      ride.at(t);
    const placement: IAutoMovieTransform = AutoMovieArchetypeSea.floated(
      sea,
      sample.placement,
      t,
    );
    return {
      ...sample,
      placement,
      trajectory: { ...sample.trajectory, placement },
    };
  }
  return {
    plan: ride.plan,
    duration: ride.duration,
    instants: ride.instants,
    at,
    frame: (id: Id, t: number): IAutoMovieTransform => {
      const sample: AutoMovieArchetypeRide.ISample<Id, Dimension> =
        at(t);
      return AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance(id).frame,
      );
    },
  };
}
