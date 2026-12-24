import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Let a curve of one number stay at its first and at its last value outside of its own seconds. */
export function coverSeconds(
  { times, coefficients, ...curve }: IAutoMovieStagedCurve,
  from: number,
  to: number,
): IAutoMovieStagedCurve {
  const last: number = times.length - 1;
  const [early, late]: readonly [boolean, boolean] = [
    times[0]! > from,
    times[last]! < to,
  ];
  const end: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
    coefficients,
    4 * (last - 1),
    times[last]! - times[last - 1]!,
  );
  return {
    ...curve,
    times: Float64Array.from([
      ...(early ? [from] : []),
      ...times,
      ...(late ? [to] : []),
    ]),
    coefficients: Float64Array.from([
      ...(early ? [coefficients[0]!, 0, 0, 0] : []),
      ...coefficients,
      ...(late ? [end, 0, 0, 0] : []),
    ]),
  };
}
