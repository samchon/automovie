import { AutoMovieGeometryExactPolynomialsOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import { curveStretch } from "./curveStretch";

/**
 * Read a moving leader once for all tables it drives in this body and span.
 * Only levels in the range of each piece need roots. Followers can
 * omit different rows and give different values at a shared level.
 */
export function prepareTablePieces(laws: Iterable<ILedCoordinate>) {
  let leaders: Map<number, boolean> | undefined;
  let shared = false;
  for (const { coupling } of laws) {
    if (coupling.type !== "table" || coupling.repeats) continue;
    leaders ??= new Map();
    const multiple = leaders.has(coupling.leader);
    leaders.set(coupling.leader, multiple);
    shared ||= multiple;
  }
  if (!shared || !leaders) return undefined;
  const pieces = new Map<IAutoMovieStagedCurve, Map<number, prepareTablePieces.IPiece>>();
  return (coordinate: number, curve: IAutoMovieStagedCurve, start: number, duration: number) => {
    if (!leaders.get(coordinate)) return undefined;
    let byStart = pieces.get(curve);
    if (!byStart) pieces.set(curve, (byStart = new Map()));
    const found = byStart.get(start);
    if (found && Object.is(found.duration, duration)) return found;
    const { coefficients } = curveStretch(curve, { start, end: start })!;
    const levels = new Map<number | "-0", readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[]>();
    const piece: prepareTablePieces.IPiece = {
      coefficients,
      duration,
      interior(level) {
        const key = Object.is(level, -0) ? "-0" : level;
        let roots = levels.get(key);
        if (!roots) {
          roots = AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(coefficients, duration, level).interior;
          levels.set(key, roots);
        }
        return roots;
      },
    };
    byStart.set(start, piece);
    return piece;
  };
}

export namespace prepareTablePieces {
  /** One complete piece, including its local clock and exact row crossings. */
  export interface IPiece {
    readonly coefficients: Float64Array;
    readonly duration: number;
    readonly interior: (level: number) => readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[];
  }
}
