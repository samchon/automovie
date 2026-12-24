import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { NEAREST } from "./NEAREST";
import { scalarPieces } from "./scalarPieces";

/**
 * The share of an addition that counts: from 0 at its begin up to 1 and back to 0 at its end, by
 * `3u² - 2u³` each. Where both do not fit, each takes half of the interval.
 */
export function rampPieces(
  ramp: number,
  begin: number,
  end: number,
): IAutoMovieStagedCurve {
  const seconds: number = Math.min(ramp, (end - begin) / 2);
  const steps: readonly (readonly [second: number, value: number])[] = [
    [begin, 0],
    [begin + seconds, 1],
    ...(end - begin - 2 * seconds > NEAREST ? [[end - seconds, 1] as const] : []),
    [end, 0],
  ];
  const coefficients: Float64Array = new Float64Array(4 * (steps.length - 1));
  for (let piece: number = 0; piece < steps.length - 1; ++piece) {
    const [[from, low], [to, high]] = [steps[piece]!, steps[piece + 1]!];
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      coefficients,
      4 * piece,
      to - from,
      low,
      0,
      high,
      0,
    );
  }
  return scalarPieces(
    steps.map(([second]) => second),
    coefficients,
  );
}
