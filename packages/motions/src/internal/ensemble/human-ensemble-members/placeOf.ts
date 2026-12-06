import type { IAutoMovieMotionHumanFormation, IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

/**
 * A slot as a starting place.
 */
export function placeOf(
  slot: IAutoMovieMotionHumanFormation.ISlot,
): IAutoMovieMotionHumanEnsemble.IPlace {
  return { at: slot.at, yaw: slot.heading };
}
