import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieModelCouplingSliderCrank,
} from "@automovie/interface";

import { stepModelTravel } from "./stepModelTravel";

/**
 * The slider's travel at each step of the crank it turns.
 *
 * The slider's distance from the crank's axis is the length `mjTRN_SLIDERCRANK`
 * of MuJoCo `da8449a12f` (`src/engine/engine_core_smooth.c`,
 * `mj_transmission`) computes, on the side where the rod reaches away from the
 * axis.
 *
 * @param range The crank's least and greatest turn, degrees.
 * @throws {Error} If the rod does not span the crank somewhere in the range.
 */
export function coupleSliderCrank(
  { crank, rod, step }: IAutoMovieModelCouplingSliderCrank,
  range: readonly [least: number, most: number],
): IAutoMovieAffordanceCoupling.IPoint[] {
  function reach(degrees: number): number {
    const turn: number = (degrees * Math.PI) / 180;
    const across: number = crank * Math.sin(turn);
    const square: number = rod * rod - across * across;
    if (!(square > 0))
      throw new Error(
        `a rod of ${rod} m does not reach the slider when a crank of ${crank} m stands at ${degrees} degrees`,
      );
    return crank * Math.cos(turn) + Math.sqrt(square);
  }
  const rest: number = reach(0);
  return stepModelTravel(range, step).map(
    (follower: number): IAutoMovieAffordanceCoupling.IPoint => ({
      leader: rest - reach(follower),
      follower,
    }),
  );
}
