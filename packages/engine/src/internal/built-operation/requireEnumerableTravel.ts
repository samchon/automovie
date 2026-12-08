import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieMovablePanel,
  IAutoMovieTravelMotion,
} from "@automovie/interface";

import {
  AutoMovieEngineFullTurnEpsilon,
} from "../../architecture/AutoMovieEngineFullTurnEpsilon";

/*
 * Refuse a panel whose travel the swept envelope could not enumerate.
 *
 * Travel must be ordered, nonempty and contain rest at zero, as
 * `validateBuiltEnvironment` requires. Together with the revolute full-turn cap
 * this bounds the absolute critical-angle indices, so incrementing an index
 * cannot stall at a large finite floating-point value. Direct callers receive a
 * named refusal instead of entering an enumeration outside those premises.
 */
export function requireEnumerableTravel(
  environment: IAutoMovieBuiltEnvironment,
  panel: IAutoMovieMovablePanel,
): void {
  const { min, max }: IAutoMovieTravelMotion = panel.motion;
  if (
    min > 0 ||
    max < 0 ||
    max <= min ||
    (panel.motion.kind === "revolute" &&
      max - min > 2 * Math.PI + AutoMovieEngineFullTurnEpsilon)
  )
    throw new Error(
      `panel "${panel.id}" of built environment "${environment.id}" travels [${min}, ${max}], which no swept envelope can enumerate`,
    );
}
