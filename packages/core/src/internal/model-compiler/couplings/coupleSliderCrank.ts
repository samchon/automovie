import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieModelCouplingSliderCrank,
} from "@automovie/interface";

import { prepareCrankSliderTravel } from "../../articulated-rig/prepareCrankSliderTravel";
import { stepModelTravel } from "./stepModelTravel";

/**
 * The slider's travel at each step of the crank it turns, from the line of
 * {@link prepareCrankSliderTravel} through the crank's axis.
 *
 * A rod that cannot span the crank is refused where `mj_transmission` of MuJoCo
 * `da8449a12f` (`src/engine/engine_core_smooth.c`, `mjTRN_SLIDERCRANK`) marks
 * its transmission as broken.
 *
 * @param range The crank's least and greatest turn, degrees.
 * @throws {Error} If the rod does not span the crank somewhere in the range.
 */
export function coupleSliderCrank(
  { crank, rod, step }: IAutoMovieModelCouplingSliderCrank,
  range: readonly [least: number, most: number],
): IAutoMovieAffordanceCoupling.IPoint[] {
  const travel: (turn: number) => number = prepareCrankSliderTravel(
    crank,
    rod,
    0,
  );
  return stepModelTravel(range, step).map(
    (follower: number): IAutoMovieAffordanceCoupling.IPoint => {
      const turn: number = (follower * Math.PI) / 180;
      if (!(Math.abs(crank * Math.sin(turn)) < rod))
        throw new Error(
          `a rod of ${rod} m does not reach the slider when a crank of ${crank} m stands at ${follower} degrees`,
        );
      return { leader: 0 - travel(turn), follower };
    },
  );
}
