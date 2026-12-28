import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { unrollCurve } from "../staged-motion/unrollCurve";

/** Let a curve of one number stay at its first and at its last value outside of its own seconds. */
export function coverSeconds(
  source: IAutoMovieStagedCurve,
  from: number,
  to: number,
): IAutoMovieStagedCurve {
  const curve = unrollCurve(source);
  const { times, coefficients } = curve;
  const last: number = times.length - 1;
  const [early, late]: readonly [boolean, boolean] = [
    times[0]! > from,
    times[last]! < to,
  ];
  if (!early && !late) return source;
  const end: number = !late ? 0 : curve.terminal?.[0] ?? AutoMovieGeometryCubicPieceOperations.cubicValue(
    coefficients,
    4 * (last - 1),
    times[last]! - times[last - 1]!,
  );
  return {
    kind: curve.kind,
    width: curve.width,
    ...(!late && curve.terminal && { terminal: curve.terminal }),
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
