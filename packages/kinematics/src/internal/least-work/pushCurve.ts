import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigRange,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { cubicLevels } from "./cubicLevels";
import { curveStretch } from "./curveStretch";
import { cutSeconds } from "./cutSeconds";
import { restartCubic } from "./restartCubic";
import { sumCubics } from "./sumCubics";

/**
 * Move a number only as far as two bounds beside a curve push it, or give `null` when they never do.
 *
 * It stands while it lies between them. One that comes against it takes it along, and it stays where
 * that one turns back. So it remembers how far it was pushed, as a ratchet does.
 *
 * @param room Where the bounds lie beside the curve, the greater one above the other.
 * @param value The number at the begin of the interval.
 */
export function pushCurve(
  curve: IAutoMovieStagedCurve,
  room: IAutoMovieRigRange,
  value: number,
  interval: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve | null {
  const { cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const times: number[] = [];
  const coefficients: number[] = [];
  let at: number = value;
  let isPushed: boolean = false;
  const seconds: readonly number[] = cutSeconds([], interval, listCurveKnots(curve, interval.start, interval.end));
  for (let piece: number = 1; piece < seconds.length; ++piece) {
    const [start, end]: readonly [number, number] = [
      seconds[piece - 1]!,
      seconds[piece]!,
    ];
    const own: Float64Array = curveStretch(curve, { start, end: start })!.coefficients;
    const strips: { from: number; to: number; initial: number; beside?: number }[] = [];
    const turns = AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(own, end - start, 0, 0, 1);
    const cuts: readonly number[] = [
      0,
      ...turns.interior.flatMap((root) => [root.start, root.end]),
      end - start,
    ];
    for (let index: number = 1; index < cuts.length; ++index) {
      const [from, to]: readonly [number, number] = [
        cuts[index - 1]!,
        cuts[index]!,
      ];
      if (from >= to) continue;
      const [before, after]: readonly [number, number] = [
        cubicValue(own, 0, from),
        cubicValue(own, 0, to),
      ];
      // Between two turns the curve runs one way, so only the bound behind it can push.
      const beside: number = after > before ? room.least : room.most;
      const isReached: boolean = after > before
        ? after + beside > at
        : after < before && after + beside < at;
      if (!isReached) {
        strips.push({ from, to, initial: at });
        continue;
      }
      const isMet: boolean = after > before
        ? before + beside >= at
        : before + beside <= at;
      const met: number = isMet
        ? from
        : (cubicLevels(own, end - start, at - beside).find((
          second: number,
        ): boolean => from < second && second < to) ?? to);
      if (from < met) strips.push({ from, to: met, initial: at });
      if (met < to) strips.push({ from: met, to, initial: at, beside });
      at = after + beside;
      isPushed = true;
    }
    // A rounded switch can also move backwards by a whole clock step
    // while both neighbouring strips still have positive duration.
    const rounded = strips.some(({ from, to }) =>
      start + from - start !== from || start + to - start !== to);
    if (!rounded) {
      for (const strip of strips) write(strip, start + strip.from);
      continue;
    }
    // Several local changes can fit into one step of a late clock. Keep
    // both readable neighbours and carry the ratchet through every change.
    const borders: Set<number> = new Set([start, end]);
    for (const { from } of strips) {
      const root = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot({ start: from, end: from }, start);
      if (root.start > start && root.start < end) borders.add(root.start);
      if (root.end > start && root.end < end) borders.add(root.end);
    }
    const sorted: number[] = [...borders].sort((a, b) => a - b);
    const valueAt = (time: number): number => {
      const strip = strips.find(({ to }) => time < to);
      if (!strip) return at;
      if (time === strip.from || strip.beside === undefined) return strip.initial;
      return cubicValue(own, 0, time) + strip.beside;
    };
    for (let i = 1; i < sorted.length; ++i) {
      const left: number = sorted[i - 1]!;
      const right: number = sorted[i]!;
      const strip = strips.find(({ from, to }) => from <= left - start && right - start <= to);
      if (strip) write(strip, left);
      else {
        const first: number = valueAt(left - start);
        times.push(left);
        coefficients.push(first, (valueAt(right - start) - first) / (right - left), 0, 0);
      }
    }

    function write(strip: (typeof strips)[number], second: number): void {
      times.push(second);
      if (strip.beside === undefined) coefficients.push(strip.initial, 0, 0, 0);
      else coefficients.push(...restartCubic(sumCubics([own], [1], strip.beside), second - start));
    }
  }
  if (!isPushed) return null;
  return {
    kind: "scalar",
    width: 1,
    times: Float64Array.of(...times, interval.end),
    coefficients: Float64Array.from(coefficients),
  };
}
