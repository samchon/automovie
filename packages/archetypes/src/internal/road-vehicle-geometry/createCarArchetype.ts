import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { buildCarArchetype } from "./buildCarArchetype";
import { drawCarArchetype } from "./drawCarArchetype";

/**
 * Builds a car: a sedan, hatchback, panel van or crew-cab pickup, with doors,
 * windows, a bonnet and a boot, tailgate or sliding door that open, reclining
 * seats, the driver's controls, and road wheels that steer and spin.
 */
export function createCarArchetype(
  params: AutoMovieArchetypeCar.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCar.Affordance,
  AutoMovieArchetypeCar.Dimension
> {
  const result = drawCarArchetype(params, seed);
  return result.success
    ? { success: true, value: buildCarArchetype(result.value, params.id) }
    : result;
}
