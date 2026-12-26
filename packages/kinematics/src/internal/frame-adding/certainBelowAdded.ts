import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

import { listKeys } from "../joint-keeping/listKeys";
import type { ITimed } from "../leg-solving/ITimed";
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
  const collect = ({ times }: IAutoMovieStagedCurve): void => {
    borders.add(times[0]!);
    borders.add(times.at(-1)!);
    for (let i: number = 1; i < times.length - 1; ++i) inner.add(times[i]!);
  };
  for (const layer of [movement.corrections, movement.raised])
    for (const piece of layer ?? []) {
      if (piece.body !== body) continue;
      const curve: IAutoMovieStagedCurve | null = piece.coordinates[coordinate] ?? null;
      if (curve !== null) collect(curve);
    }
  const added: IAutoMovieStagedCurve[] = [];
  for (const part of movement.added.parts)
    if (part.body === body && part.coordinate === coordinate) {
      added.push(part.curve);
      collect(part.curve);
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
    borders.add(seconds[from]!);
    borders.add(seconds[to]!);
    if (statement.type === "path")
      for (const moment of moments) borders.add(seconds[moment]!);
  }
  for (const time of borders) inner.delete(time);
  return inner.size === 0 && added.length === 0
    ? null
    : certainBetweenPoses(movement.pieces, body, coordinate, added, inner, [...borders]);
}
