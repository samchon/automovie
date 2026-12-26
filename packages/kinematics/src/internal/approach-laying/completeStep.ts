import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import { FINEST } from "./FINEST";
import type { IUnitStep } from "./IUnitStep";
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

/**
 * Part of a step that is done at least when its target is met with speed.
 *
 * A choice, no measurement. With less the movement runs on far behind the target: 3.1
 * times its way when 0.32 are done, 6.1 times at a share of 0.3. A higher speed is given
 * by the second term, and up to 2.9 times the mean speed a coordinate then goes back by
 * at most 1.3 hundredths of its way. It is a share, so it holds for every size.
 */
const LEAST_DONE = 0.32;
