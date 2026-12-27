import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { IUnitStep } from "./IUnitStep";
import { completeStep } from "./completeStep";

/**
 * Write the step of a peak as three cubics over the share of its time.
 *
 * @param peak From one third to two thirds. A step that is met at its end has one for each.
 */
export function prepareUnitStep(peak: number): IUnitStep {
  const { bends, thirds } = AutoMovieKinematicsEasedStep.shape({
    peak,
    meets: { type: "share", share: 1 },
  }).value!;
  const times: Float64Array = Float64Array.of(0, ...bends, 1);
  const coefficients: Float64Array = new Float64Array(12);
  let [value, rate, bend] = [0, 0, 0];
  thirds.forEach((third, piece) => {
    const u: number = times[piece + 1]! - times[piece]!;
    coefficients.set([value, rate, bend / 2, third / 6], 4 * piece);
    value = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * piece, u);
    rate = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, 4 * piece, u);
    bend += third * u;
  });
  return completeStep(peak, times, coefficients);
}
