import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
} from "@automovie/interface";

import { prepareHumanRiseLegs } from "../../compose/internal/prepareHumanRiseLegs";
import { prepareHumanRiseLift } from "../../compose/internal/prepareHumanRiseLift";
import { prepareHumanTrunkPoseSunk } from "../../internal/trunk-pose/prepareHumanTrunkPoseSunk";
import { prepareMinimizeHumanBrent } from "../../posture/internal/prepareMinimizeHumanBrent";

/**
 * Prepare the head goal's optional changes of height, on the feet beneath it.
 *
 * The limits come from the original kiss heel lift and embrace knee sink.
 * Brent's bounded minimizer finds a feasible bracket at a preparation key.
 * Bisection then selects the lowest sufficient adjustment in that bracket.
 */
export function prepareTrunkHeadRecourse(
  body: IAutoMovieMotionHumanBody,
  order: readonly ("rise" | "lower")[],
  tolerance: number,
): <T>(
  posture: IAutoMovieMotionHumanPosture,
  initial: T,
  fit: (posture: IAutoMovieMotionHumanPosture) => T,
  miss: (result: T) => number,
) => T {
  const lower = prepareHumanTrunkPoseSunk(body);
  const resolutions: Readonly<Record<"rise" | "lower", number>> = {
    rise: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
    lower: AutoMovieEngineFilmTolerance.REFINEMENT,
  };
  return <T>(
    posture: IAutoMovieMotionHumanPosture,
    initial: T,
    fit: (posture: IAutoMovieMotionHumanPosture) => T,
    miss: (result: T) => number,
  ): T => {
    const { leftLeg, rightLeg } = posture.limbs;
    if (
      leftLeg?.planted !== true || rightLeg?.planted !== true ||
      leftLeg.rotation === undefined || rightLeg.rotation === undefined
    ) return initial;
    const stance: IAutoMovieMotionHumanRise.Stance = {
      left: { ankle: leftLeg.point, rotation: leftLeg.rotation },
      right: { ankle: rightLeg.point, rotation: rightLeg.rotation },
    };
    let nearest: T = initial;
    for (const mode of order) {
      const limit: number = mode === "rise" ? 35 : 0.12;
      const resolution: number = resolutions[mode];
      const shift = mode === "rise"
        ? prepareHumanRiseLift(body, stance)
        : undefined;
      const legs = mode === "rise"
        ? prepareHumanRiseLegs({
            body,
            stance,
            start: 0,
            end: limit,
            degrees: (value) => value,
          })
        : undefined;
      function at(amount: number): T {
        if (legs === undefined || shift === undefined)
          return fit(lower(posture, amount, 0, 0));
        let raised: IAutoMovieMotionHumanPosture = {
          ...posture,
          root: AutoMovieEngineVector3.add(posture.root, shift(amount)),
        };
        for (const leg of legs) raised = leg.write(raised, amount);
        return fit(raised);
      }
      const end: T = at(limit);
      const endMiss: number = miss(end);
      let high: number = limit;
      let admitted: T = end;
      if (endMiss > tolerance) {
        const best = prepareMinimizeHumanBrent(resolution / 4)(
          (amount: number): number => miss(at(amount)),
          0,
          limit,
        );
        if (best.value < endMiss) {
          high = best.at;
          admitted = at(high);
        }
      }
      if (miss(admitted) < miss(nearest)) nearest = admitted;
      if (miss(admitted) > tolerance) continue;
      let low: number = 0;
      while (high - low > resolution) {
        const middle: number = (low + high) / 2;
        const tested: T = at(middle);
        if (miss(tested) <= tolerance) {
          high = middle;
          admitted = tested;
        } else low = middle;
      }
      return admitted;
    }
    return nearest;
  };
}
