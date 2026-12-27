import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { listKeys } from "../joint-keeping/listKeys";
import type { ITimed } from "../leg-solving/ITimed";
import { curveEnd } from "../staged-motion/curveEnd";
import type { IMeasuredLayers } from "./IMeasuredLayers";
import { certainBetweenPoses } from "./certainBetweenPoses";

/**
 * Prepare a bound on the rate needed below additions.
 *
 * A drawing knot is not a required pose even when
 * several fitted layers or an unrelated phase break there.
 *
 * The two weighted means of the acceleration see the same poses as the
 * speed, including an independent key coincident with an addition.
 */
export function certainBelowAdded(
  timed: ITimed,
  movement: IMeasuredLayers,
): (
  body: number,
  coordinate: number,
  interval: IAutoMovieMotionInterval,
  order: 1 | 2,
) => number | null {
  const prepared: Map<number, Map<number, Bound | null>> = new Map();
  return (body, coordinate, interval, order) => {
    let parts: Map<number, Bound | null> | undefined = prepared.get(body);
    if (parts === undefined) {
      parts = new Map();
      prepared.set(body, parts);
    }
    let bound: Bound | null | undefined = parts.get(coordinate);
    if (bound === undefined) {
      bound = prepareBound(timed, movement, body, coordinate);
      parts.set(coordinate, bound);
    }
    return bound === null ? null : bound(interval, order);
  };
}

type Bound = ReturnType<typeof certainBetweenPoses>;

/** Keep the keys, held boundaries and the prefix that an earlier leg finished. */
function prepareBound(
  { schedule: { seconds }, staging, reads, begin, rates }: ITimed,
  movement: IMeasuredLayers,
  body: number,
  coordinate: number,
): Bound | null {
  const inner: Set<number> = new Set();
  const borders: Set<number> = new Set();
  const ranges = new Map<number, readonly [number, number]>();
  const repeated: IAutoMovieStagedCurve[] = [];
  const collect = (curve: IAutoMovieStagedCurve): void => {
    const { times, repeats } = curve;
    if (repeats) repeated.push(curve);
    for (let i: number = 1; i < times.length - 1; ++i) inner.add(times[i]!);
  };
  for (const layer of [
    movement.stated,
    movement.corrections,
    movement.raised,
  ]) {
    // A split of one layer is not a required pose. Keep both outer
    // boundaries of each run as well as any independent constraints below.
    const starts = new Set<number>();
    const ends = new Set<number>();
    for (const piece of layer ?? []) {
      if (piece.body !== body) continue;
      const curve: IAutoMovieStagedCurve | null = piece.coordinates[coordinate] ??
        null;
      if (curve === null) continue;
      collect(curve);
      starts.add(curve.times[0]!);
      ends.add(curveEnd(curve));
    }
    for (const at of starts) (ends.has(at) ? inner : borders).add(at);
    for (const at of ends) if (!starts.has(at)) borders.add(at);
  }
  const added: IAutoMovieStagedCurve[] = [];
  for (const part of movement.added.parts)
    if (part.body === body && part.coordinate === coordinate) {
      added.push(part.curve);
      collect(part.curve);
      borders.add(part.curve.times[0]!);
      borders.add(curveEnd(part.curve));
    }
  // Only played knots can become accidental poses. Probe those knots
  // directly instead of expanding every pass of a long drawing.
  if (repeated.length > 0)
    for (const piece of movement.pieces) {
      if (piece.body !== body) continue;
      for (const second of piece.coordinates[coordinate]?.times ?? [])
        for (const { times, repeats } of repeated) {
          const spot = Cubic.locateCurvePiece(
            times,
            second,
            "right",
            repeats!.count,
          );
          if (!spot.outside && second > times[0]! && spot.seconds === 0) {
            inner.add(second);
            break;
          }
        }
    }
  if (inner.size === 0 && added.length === 0) return null;

  borders.add(seconds[begin]!);
  for (const intervals of [movement.locks, rates])
    for (const one of intervals ?? [])
      if (one.body === body && one.coordinate === coordinate) {
        borders.add(one.interval.start);
        borders.add(one.interval.end);
      }
  for (const index of reads.bodies[body]!.coordinates[coordinate]!) {
    const resolved = staging.statements[index]!;
    const { statement, from, to, moments, coordinates } = resolved;
    if (statement.type === "keys") {
      for (const { moment, use } of listKeys(resolved))
        if (use.body === body && use.coordinates.includes(coordinate))
          borders.add(seconds[moment]!);
      continue;
    }
    // A key of another coordinate in the same base is joined across.
    if (statement.type === "base") {
      let use: number = 0;
      for (const [key, { values }] of statement.keys.entries()) {
        for (let i: number = 0; i < values.length; ++i)
          if (coordinates[use++]!.coordinates.includes(coordinate))
            borders.add(seconds[moments[key + 2]!]!);
      }
    }
    if (statement.type === "addition" || statement.type === "lock") continue;
    // A coordinate interval leaves the solver a choice of values. Keep
    // the intersection when several such goals meet at the same second.
    const use = coordinates[0];
    if (statement.type === "goal" && statement.aim.type === "measure" &&
        statement.aim.measure.type === "coordinate" && use?.body === body &&
        use.coordinates.length === 1 && use.coordinates[0] === coordinate) {
      const { least, most } = statement.aim.within;
      const low = least ?? -Infinity;
      const high = most ?? Infinity;
      if (typeof low === "number" && typeof high === "number" && low < high) {
        for (const second of [seconds[from]!, seconds[to]!]) {
          const prior = ranges.get(second);
          ranges.set(
            second,
            prior === undefined
              ? [low, high]
              : [Math.max(low, prior[0]), Math.min(high, prior[1])],
          );
        }
        continue;
      }
    }
    borders.add(seconds[from]!);
    borders.add(seconds[to]!);
    if (statement.type === "path")
      for (const moment of moments) borders.add(seconds[moment]!);
  }
  for (const time of borders) {
    inner.delete(time);
    ranges.delete(time);
  }
  for (const [second, [least, most]] of ranges) {
    borders.add(second);
    if (least >= most) ranges.delete(second);
  }
  return inner.size === 0 && added.length === 0 && ranges.size === 0
    ? null
    : certainBetweenPoses(
        movement.pieces,
        body,
        coordinate,
        added,
        inner,
        [...borders],
        ranges,
      );
}
