import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieStagedMotion } from "@automovie/interface";

import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { cubicCrossings } from "../motion-measuring/cubicCrossings";
import { curveKnots } from "../motion-measuring/curveKnots";
import { cutCurve } from "../motion-measuring/cutCurve";
import type { IAddedCurve } from "./IAddedCurve";
import type { ITaken } from "./ITaken";

/**
 * Find what the corrections of one coordinate took from the additions on it.
 *
 * It is the part of the correction against the sign of an addition, at most its size. For one
 * addition that is one cubic or the other between two crossings, so its greatest value lies at an
 * end, a turn or a crossing. Several additions share the correction by their sizes at each
 * second. The middle of every span is read as well then.
 *
 * @param parts Every addition on this coordinate, over parts of its movement.
 */
export function takenValues(
  played: IAutoMovieStagedMotion,
  laid: IAutoMovieStagedMotion,
  parts: readonly IAddedCurve[],
): readonly ITaken[] {
  const { cubicTurns, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const { body, coordinate } = parts[0]!;
  const [own, before] = [played.bodies[body]!, laid.bodies[body]!];
  const found: Map<number, ITaken> = new Map(parts.map(({ addition }) => [addition, { addition, taken: 0, size: 0 }]));
  const intervals: ReadonlySet<IAutoMovieMotionInterval> = new Set(parts.map(({ interval }) => interval));
  for (const interval of intervals) {
    const { start, end } = interval;
    const over: readonly IAddedCurve[] = parts.filter((one) => one.interval === interval);
    const knots: readonly number[] = [
      ...coordinateKnots(played, own, [coordinate], interval),
      ...coordinateKnots(laid, before, [coordinate], interval),
      ...over.flatMap(({ curve }) => curveKnots(curve, interval)),
    ];
    const cuts: readonly number[] = [start, ...[...new Set(knots)].sort((a, b) => a - b), end];
    for (const [index, to] of cuts.slice(1).entries()) {
      const from: number = cuts[index]!;
      const seconds: number = to - from;
      const below: Float64Array = coordinateCubic(laid, before, coordinate, from);
      const less = (cubic: Float64Array): Float64Array => cubic.map((one, power) => one - below[power]!);
      const correction: Float64Array = less(coordinateCubic(played, own, coordinate, from));
      const additions: readonly Float64Array[] = over.map(({ curve }) => less(cutCurve(curve, 0, from)));
      const shares: readonly Float64Array[] = additions.map((one) => one.map((value, power) => value + correction[power]!));
      const places: readonly number[] = [
        0, seconds / 2, seconds,
        ...[correction, ...additions].flatMap((cubic) => cubicTurns(cubic, 0, 0, seconds)),
        ...[correction, ...additions, ...shares].flatMap((cubic) => cubicCrossings(cubic, seconds, 0)),
      ];
      for (const place of places) {
        const c: number = cubicValue(correction, 0, place);
        const values: readonly number[] = additions.map((cubic) => cubicValue(cubic, 0, place));
        const whole: number = values.reduce((sum, value) => sum + Math.abs(value), 0);
        for (const [number, value] of values.entries()) {
          if (value === 0) continue;
          const size: number = Math.abs(value);
          const taken: number = Math.min(size, (Math.max(0, -c * Math.sign(value)) * size) / whole);
          const { addition } = over[number]!;
          const most: ITaken = found.get(addition)!;
          found.set(addition, { addition, taken: Math.max(most.taken, taken), size: Math.max(most.size, size) });
        }
      }
    }
  }
  return [...found.values()];
}
