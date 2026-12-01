import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeShoppingTrolley } from "../AutoMovieArchetypeShoppingTrolley";
import { buildCartConstruction } from "../internal/buildCartConstruction";
import { buildCartTrolley } from "../internal/buildCartTrolley";

/*
 * Shopping trolley.
 *
 * A four-castor basket carrier pushed from the rear bar at −Z. The basket floor
 * supports upright cargo.
 * Parameter params: The scene identity and the dimensions and catalogue choices
 * this carrier admits.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function createShoppingTrolley(
  params: AutoMovieArchetypeShoppingTrolley.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeShoppingTrolley.Affordance,
  AutoMovieArchetypeShoppingTrolley.Dimension
> {
  return buildCartConstruction("trolley", params, seed, buildCartTrolley);
}
