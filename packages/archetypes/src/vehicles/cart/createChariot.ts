import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeChariot } from "../AutoMovieArchetypeChariot";
import { buildCartConstruction } from "../internal/buildCartConstruction";
import { buildCartChariot } from "../internal/buildCartChariot";

/*
 * Two-wheeled standing chariot.
 *
 * The pole coupling leads along +Z from the axle. The platform and rail support
 * standing performers.
 * Parameter params: The scene identity and the dimensions and catalogue choices
 * this carrier admits.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function createChariot(
  params: AutoMovieArchetypeChariot.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeChariot.Affordance,
  AutoMovieArchetypeChariot.Dimension
> {
  return buildCartConstruction("chariot", params, seed, buildCartChariot);
}
