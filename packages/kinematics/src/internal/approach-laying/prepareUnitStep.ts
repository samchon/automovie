import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { IUnitStep } from "./IUnitStep";

/**
 * Part of a step that is done at least when its target is met with speed.
 *
 * A choice, no measurement. With less the movement runs on far behind the target: 3.1
 * times its way when 0.32 are done, 6.1 times at a share of 0.3. A higher speed is given
 * by the second term, and up to 2.9 times the mean speed a coordinate then goes back by
 * at most 1.3 hundredths of its way. It is a share, so it holds for every size.
 */
const LEAST_DONE = 0.32;

/** Write the step of a peak as three cubics over the share of its time. */
export function prepareUnitStep(peak: number): IAutoMovieStagingResult<IUnitStep> {
  const shaped = AutoMovieKinematicsEasedStep.shape({ peak, meets: { type: "share", share: 1 } });
  if (!shaped.success) return shaped;
  const times: Float64Array = Float64Array.of(0, ...shaped.value.bends, 1);
  const coefficients: Float64Array = new Float64Array(12);
  let [value, rate, bend] = [0, 0, 0];
  shaped.value.thirds.forEach((third, piece) => {
    const u: number = times[piece + 1]! - times[piece]!;
    coefficients.set([value, rate, bend / 2, third / 6], 4 * piece);
    value = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * piece, u);
    rate = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, 4 * piece, u);
    bend += third * u;
  });
  const piece: number = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4, times[2]! - times[1]!) < LEAST_DONE ? 2 : 1;
  const low: number = times[piece]! + AutoMovieGeometryMath.bracketedBisection(
    (u) => AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * piece, u) < LEAST_DONE,
    0, times[piece + 1]! - times[piece]!, 1e-12,
  );
  return { success: true, value: { peak, times, coefficients, low } };
}
