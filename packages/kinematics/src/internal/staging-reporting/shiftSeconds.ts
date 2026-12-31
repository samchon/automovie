import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { cubicFrom } from "../motion-measuring/cubicFrom";
import { rootsBetween } from "../path-laying/rootsBetween";
import { curveEnd } from "../staged-motion/curveEnd";
import { scaleCubics } from "./scaleCubics";

/**
 * Cuts and interior turns of a shift or goal. A rotation of the axes
 * preserves length, so a maximum size occurs at a cut or a zero of
 * the inner product of the vector and its derivative. Component turns
 * also expose changes of direction with nearly constant size.
 */
export function shiftSeconds(
  curve: IAutoMovieStagedCurve,
  during: IAutoMovieMotionInterval,
  time: number = 1e-3,
): readonly number[] {
  const start = Math.max(during.start, curve.times[0]!);
  const end = Math.min(during.end, curveEnd(curve));
  if (start > end) return [];
  const cuts = [...new Set([start, ...listCurveKnots(curve, start, end), end])].sort(
    (a, b) => a - b,
  );
  const found = [...cuts];
  for (let i = 1; i < cuts.length; ++i) {
    const from = cuts[i - 1]!;
    const seconds = cuts[i]! - from;
    const slope = new Array<number>(6).fill(0);
    const rows = Array.from({ length: curve.width }, (_, axis) =>
      cubicFrom(curve, axis, from),
    );
    for (const part of scaleCubics(rows, seconds)) {
      for (const t of AutoMovieGeometryCubicPieceOperations.cubicTurns(part, 0, 0, 1))
        found.push(from + t * seconds);
      for (let a = 0; a < 4; ++a)
        for (let b = 1; b < 4; ++b)
          slope[a + b - 1] = slope[a + b - 1]! + part[a]! * b * part[b]!;
    }
    const near: number = seconds > 0 ? Math.min(1e-5, Math.max(0, time) / seconds) : 1e-5;
    for (const t of rootsBetween(slope, 0, 1, near))
      found.push(from + t * seconds);
  }
  return found;
}
