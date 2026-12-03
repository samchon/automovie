import type {
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { HumanSkill } from "../../skill/internal/HumanSkill";

/*
 * A row of the spread table at the source's skill on one axis.
 * Parameter source: The action's variation.
 * Parameter axis: The skill axis the spread is read on.
 * Parameter spread: The spread's novice and elite values.
 * Returns: The spread at `variation` 1, in the row's unit.
 */
export function humanVariationDrawQuantity(
  source: IAutoMovieMotionHumanVariation.ISource,
  axis: IAutoMovieProficiency.Axis,
  spread: readonly [number, number],
): number {
  return HumanSkill.quantity(source.skill, axis, spread[0], spread[1]);
}
