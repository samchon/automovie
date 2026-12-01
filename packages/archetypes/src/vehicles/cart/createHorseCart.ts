import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeHorseCart } from "../AutoMovieArchetypeHorseCart";
import { buildCartConstruction } from "../internal/buildCartConstruction";
import { buildCartHorseCart } from "../internal/buildCartHorseCart";
import { fitCartHarness } from "../internal/fitCartHarness";

/*
 * Horse-drawn two-wheeled cart.
 *
 * The axle crosses X at the origin. The coupling is ahead along +Z. The seat,
 * footboard and driving-line contacts move with the cart.
 * Parameter params: The scene identity and the dimensions and catalogue choices
 * this carrier admits.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function createHorseCart(
  params: AutoMovieArchetypeHorseCart.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHorseCart.Affordance,
  AutoMovieArchetypeHorseCart.Dimension
> {
  return buildCartConstruction(
    "cart",
    params,
    seed,
    buildCartHorseCart,
    fitCartHarness,
  );
}
