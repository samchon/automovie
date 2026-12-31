import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import { cubicLevels } from "../least-work/cubicLevels";
import { rootsBetween } from "../path-laying/rootsBetween";
import { scaleCubics } from "./scaleCubics";

/**
 * Interior candidates for the greatest reduction of each simultaneous addition.
 *
 * Between changes of sign the total size W is cubic. Where a correction c
 * opposes a part a, the loss is capped at |a| when c reaches ±W. Before that
 * cap the loss is -ca/W. Its derivative vanishes where (ca)'W - caW' does.
 * Only sign changes matter for extrema. A zero of W is already a cut and
 * every share vanishes there.
 */
export function shareTurns(
  parts: readonly Float64Array[],
  change: Float64Array,
  seconds: number,
  time: number = 1e-3,
): readonly number[] {
  if (parts.length === 1) {
    const part = parts[0]!;
    const rest = part.map((value, i) => value + change[i]!);
    return [
      0,
      seconds / 2,
      seconds,
      ...AutoMovieGeometryCubicPieceOperations.cubicTurns(part, 0, 0, seconds),
      ...AutoMovieGeometryCubicPieceOperations.cubicTurns(change, 0, 0, seconds),
      ...[part, change, rest].flatMap((row) => cubicLevels(row, seconds, 0)),
    ];
  }
  const rows = scaleCubics([...parts, change], seconds);
  const correction = rows.at(-1)!;
  const additions = rows.slice(0, -1);
  // At a smooth interior extremum (slope = 0) the peak value error is O(dt^2), so
  // dt <= min(1e-5, time / seconds) preserves < 1e-9 peak value accuracy without 53-step EPS bisection.
  const near: number = seconds > 0 ? Math.min(1e-5, Math.max(0, time) / seconds) : 1e-5;
  const points = new Set<number>([0, 1]);
  for (const part of additions) {
    for (const at of AutoMovieGeometryCubicPieceOperations.cubicTurns(part, 0, 0, 1)) points.add(at);
    for (const at of cubicLevels(part, 1, 0)) points.add(at);
  }
  for (const at of AutoMovieGeometryCubicPieceOperations.cubicTurns(correction, 0, 0, 1)) points.add(at);
  const cuts = [...points].sort((a, b) => a - b);
  const capped = new Float64Array(4);
  for (let index = 1; index < cuts.length; ++index) {
    const from = cuts[index - 1]!;
    const to = cuts[index]!;
    const middle = from + (to - from) / 2;
    const whole = [0, 0, 0, 0];
    for (const part of additions) {
      const sign = Math.sign(AutoMovieGeometryCubicPieceOperations.cubicValue(part, 0, middle));
      for (let power = 0; power < 4; ++power)
        whole[power] = whole[power]! + sign * part[power]!;
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; ++i) capped[i] = whole[i]! + sign * correction[i]!;
      for (const at of cubicLevels(capped, 1, 0))
        if (from < at && at < to) points.add(at);
    }
    for (const part of additions) {
      const product = new Float64Array(7);
      for (let i = 0; i < 4; ++i)
        for (let j = 0; j < 4; ++j)
          product[i + j] = product[i + j]! + part[i]! * correction[j]!;
      const slope: number[] = new Array<number>(9).fill(0);
      for (let i = 0; i < product.length; ++i)
        for (let j = 0; j < 4; ++j)
          if (i !== j)
            slope[i + j -
              1] =
              slope[i + j -
              1]! + (i -
              j) * product[i]! * whole[j]!;
      for (const at of rootsBetween(slope, from, to, near)) points.add(at);
    }
  }
  points.add(0.5);
  return Array.from(points, (fraction) => fraction * seconds);
}
