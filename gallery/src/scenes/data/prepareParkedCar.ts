import type { AutoMovieArchetypeCar } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";

/**
 * The places of a parked car's contacts in the world. The car faces `+Z` with
 * the middle of its wheelbase on the world's X axis.
 *
 * @param car The parked model.
 * @param x Lateral placement in world metres.
 * @param state Absolute hinge angles in degrees. Omit for the parked pose.
 * @returns The world origin of a named contact.
 */
export function prepareParkedCar(
  car: Parameters<typeof AutoMovieArchetypeCar.vehicle>[0],
  x: number,
  state?: Partial<Record<AutoMovieArchetypeCar.Affordance, number>>,
): (id: AutoMovieArchetypeCar.Affordance) => IAutoMovieVector3 {
  const posed =
    state === undefined
      ? car
      : ArchetypeRegistry.requireValue(car.articulate(state));
  return (id: AutoMovieArchetypeCar.Affordance): IAutoMovieVector3 => {
    const at: IAutoMovieVector3 = posed.affordance(id).frame.translation;
    return { x: x + at.x, y: at.y, z: at.z };
  };
}
