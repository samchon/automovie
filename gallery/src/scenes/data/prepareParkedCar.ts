import {
  AutoMovieArchetype,
  AutoMovieArchetypeArticulation,
  type AutoMovieArchetypeCar,
} from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";

/**
 * Admit one parked car pose and read only the requested handle origins.
 * The car faces +Z with its wheelbase centred on the world's X axis.
 *
 * @param car The parked model or its immutable parameter view.
 * @param x Lateral placement in world metres.
 * @param state Absolute hinge angles in degrees. Omit for the parked pose.
 * @returns World origins sharing the admitted travels of this one opening.
 */
export function prepareParkedCar(
  car: Parameters<typeof AutoMovieArchetypeCar.vehicle>[0] | AutoMovieArchetypeCar.IView,
  x: number,
  state?: Partial<Record<AutoMovieArchetypeCar.Affordance, number>>,
): (id: AutoMovieArchetypeCar.Affordance) => IAutoMovieVector3 {
  let model = car;
  let pose: AutoMovieArchetypeArticulation.IProjection | undefined;
  if ("read" in car) {
    if (state !== undefined)
      pose = ArchetypeRegistry.requireValue(car.read({ type: "projection", state }));
  } else if (state !== undefined) {
    const project: AutoMovieArchetypeArticulation.Project | undefined =
      AutoMovieArchetype.projection(car);
    if (project === undefined)
      model = ArchetypeRegistry.requireValue(car.articulate(state));
    else
      pose = ArchetypeRegistry.requireValue(
        project(AutoMovieArchetypeArticulation.travels(state)),
      );
  }
  return (id: AutoMovieArchetypeCar.Affordance): IAutoMovieVector3 => {
    // A missing contact keeps the model's ordinary unknown-id finding.
    const at: IAutoMovieVector3 = (pose?.frame(id) ?? rest(id)).translation;
    return { x: x + at.x, y: at.y, z: at.z };
  };

  function rest(id: AutoMovieArchetypeCar.Affordance) {
    if (!("read" in model)) return model.affordance(id).frame;
    const contact = model.read({ type: "affordance", id });
    if (!contact.success) throw contact.errors[0]!;
    return contact.value.frame;
  }
}
