import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { cubicCrossings } from "../motion-measuring/cubicCrossings";
import { curveKnots } from "../motion-measuring/curveKnots";
import { cutCurve } from "../motion-measuring/cutCurve";
import { curveEnd } from "../staged-motion/curveEnd";
import type { ITaken } from "./ITaken";

/**
 * Find what the corrections of one coordinate took from the additions and draws on it.
 *
 * It is the part of the correction against the sign of an addition, at most its size. For one
 * addition that is one cubic or the other between two crossings, so its greatest value lies at an
 * end, a turn or a crossing. Several additions share the correction by their sizes at each
 * second. The middle of every span is read as well then.
 *
 * @param laid The motion before its corrections. It holds the additions.
 * @param parts What each of them adds to this coordinate, over its own seconds alone.
 */
export function takenValues(
  played: IAutoMovieStagedMotion,
  laid: IAutoMovieStagedMotion,
  parts: readonly AutoMovieKinematicsMotionAddition.IPart[],
): readonly ITaken[] {
  const { cubicTurns, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const { body, coordinate } = parts[0]!;
  const [own, before] = [played.bodies[body]!, laid.bodies[body]!];
  const found: Map<number, ITaken> = new Map(
    parts.map(({ statement }) => [
      statement,
      { addition: statement, taken: 0, size: 0 },
    ]),
  );
  const spans: readonly IAutoMovieMotionInterval[] = parts.map(({ curve }) => ({
    start: curve.times[0]!,
    end: curveEnd(curve),
  }));
  for (const { interval: placed } of before.placements) {
    const start: number = Math.max(
      placed.start,
      Math.min(...spans.map((span) => span.start)),
    );
    const end: number = Math.min(
      placed.end,
      Math.max(...spans.map((span) => span.end)),
    );
    if (start >= end) continue;
    const interval: IAutoMovieMotionInterval = { start, end };
    const knots: readonly number[] = [
      ...coordinateKnots(played, own, [coordinate], interval),
      ...coordinateKnots(laid, before, [coordinate], interval),
      ...parts.flatMap(({ curve }) => curveKnots(curve, interval)),
    ];
    const cuts: readonly number[] = [
      start,
      ...[...new Set(knots)].sort((a, b) => a - b),
      end,
    ];
    for (const [index, to] of cuts.slice(1).entries()) {
      const from: number = cuts[index]!;
      const seconds: number = to - from;
      const over: readonly number[] = [...parts.keys()].filter(
        (number) => spans[number]!.start <= from && to <= spans[number]!.end,
      );
      if (over.length === 0) continue;
      const below: Float64Array = coordinateCubic(
        laid,
        before,
        coordinate,
        from,
      );
      const correction: Float64Array = coordinateCubic(played, own, coordinate, from).map(
        (one, power) => one - below[power]!,
      );
      const additions: readonly Float64Array[] = over.map((number) =>
        cutCurve(parts[number]!.curve, 0, from),
      );
      const shares: readonly Float64Array[] = additions.map((one) =>
        one.map((value, power) => value + correction[power]!),
      );
      const places: readonly number[] = [
        0,
        seconds / 2,
        seconds,
        ...[correction, ...additions].flatMap((cubic) => cubicTurns(cubic, 0, 0, seconds)),
        ...[correction, ...additions, ...shares].flatMap((cubic) => cubicCrossings(cubic, seconds, 0)),
      ];
      for (const place of places) {
        const c: number = cubicValue(correction, 0, place);
        const values: readonly number[] = additions.map((cubic) =>
          cubicValue(cubic, 0, place),
        );
        const whole: number = values.reduce(
          (sum, value) => sum + Math.abs(value),
          0,
        );
        for (const [number, value] of values.entries()) {
          if (value === 0) continue;
          const size: number = Math.abs(value);
          const taken: number = Math.min(
            size,
            (Math.max(0, -c * Math.sign(value)) * size) / whole,
          );
          const addition: number = parts[over[number]!]!.statement;
          const most: ITaken = found.get(addition)!;
          found.set(addition, {
            addition,
            taken: Math.max(most.taken, taken),
            size: Math.max(most.size, size),
          });
        }
      }
    }
  }
  return [...found.values()];
}
