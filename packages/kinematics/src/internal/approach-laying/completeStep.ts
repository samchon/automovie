import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import { FINEST } from "./FINEST";
import type { IUnitStep } from "./IUnitStep";
import { LEAST_DONE } from "./LEAST_DONE";
import { solveBracket } from "./solveBracket";

/**
 * Add to the three cubics of a step the least share at which a target is met with speed.
 *
 * @param times 0, both bends and 1.
 */
export function completeStep(
  peak: number,
  times: Float64Array,
  coefficients: Float64Array,
): IUnitStep {
  const piece: number = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4, times[2]! - times[1]!) < LEAST_DONE
    ? 2
    : 1;
  const low: number = times[piece]! + solveBracket(
    (u) => AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * piece, u) - LEAST_DONE,
    0,
    times[piece + 1]! - times[piece]!,
    FINEST,
  );
  return { peak, times, coefficients, low };
}
