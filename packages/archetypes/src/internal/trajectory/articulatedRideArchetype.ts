import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";

import { alongRideArchetype } from "./alongRideArchetype";

/** Ride a rigid articulated model. */
export function articulatedRideArchetype<Id extends string, D extends string>(
  model: AutoMovieArchetype<Id, D>,
  plan: AutoMovieArchetypeTrajectory.IPlan,
  read: (
    state: AutoMovieArchetypeTrajectory.IState,
    t: number,
    contact?: Id,
  ) => Partial<Record<Id, number>>,
  options: AutoMovieArchetypeRide.IArticulatedOptions = {},
): AutoMovieArchetypeRide.IRide<Id, D> {
  const site: ReturnType<typeof model.prepareArticulateSite> =
    model.prepareArticulateSite();
  return alongRideArchetype(
    model,
    plan,
    (
      state: AutoMovieArchetypeTrajectory.IState,
      t: number,
    ): AutoMovieArchetypeRide.IPose<Id, D> => {
      return {
        get archetype(): typeof model {
          return model.articulate(read(state, t));
        },
        placement: options.placement?.(state, t) ?? state.placement,
        ...(site === undefined
          ? {}
          : {
              frame: (id: Id): IAutoMovieTransform | undefined =>
                site(id, read(state, t, id))?.frame,
            }),
      };
    },
    options.instants,
  );
}
