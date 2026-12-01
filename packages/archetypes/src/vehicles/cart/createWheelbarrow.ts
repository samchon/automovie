import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeWheelbarrow } from "../AutoMovieArchetypeWheelbarrow";
import { buildCartConstruction } from "../internal/buildCartConstruction";
import { buildCartWheelbarrow } from "../internal/buildCartWheelbarrow";

/*
 * Wheelbarrow.
 *
 * A hand-pushed tray with a central wheel and distinct left and right grips. It
 * rests on the floor with its handles at −Z.
 * Parameter params: The scene identity and the dimensions and catalogue choices
 * this carrier admits.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function createWheelbarrow(
  params: AutoMovieArchetypeWheelbarrow.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWheelbarrow.Affordance,
  AutoMovieArchetypeWheelbarrow.Dimension
> {
  return buildCartConstruction("wheelbarrow", params, seed, buildCartWheelbarrow);
}
