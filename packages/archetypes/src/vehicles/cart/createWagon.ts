import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeWagon } from "../AutoMovieArchetypeWagon";
import { buildCartWagon } from "../internal/buildCartWagon";
import { buildCartConstruction } from "../internal/buildCartConstruction";

/*
 * Four-wheeled wagon.
 *
 * The rear axle crosses X at the origin. The front axle steers the pole and the
 * bed supports freight.
 * Parameter params: The scene identity and the dimensions and catalogue choices
 * this carrier admits.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function createWagon(
  params: AutoMovieArchetypeWagon.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWagon.Affordance,
  AutoMovieArchetypeWagon.Dimension
> {
  return buildCartConstruction("wagon", params, seed, buildCartWagon);
}
