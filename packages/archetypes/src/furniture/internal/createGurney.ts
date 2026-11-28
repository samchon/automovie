import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeGurney } from "../AutoMovieArchetypeGurney";
import { BedConstruction } from "./BedConstruction";

/*
 * A caster stretcher with a patient surface and opposed side seats.
 * Parameter params: The optional identifier, the admitted settings and any fixed
 * dimensions in the inherited units.
 * Parameter seed: Draws remaining dimensions and any model choice. Omit it for the
 * first model and band midpoints.
 * Returns: The generated model and its named local contacts.
 * For a setting this producer cannot admit.
 */
export function createGurney(
  params: AutoMovieArchetypeGurney.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeGurney.Affordance,
  AutoMovieArchetypeGurney.Dimension
> {
  return BedConstruction.gurney(params, seed);
}
