import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import { cutPieces } from "../piece-joining/cutPieces";
import type { IMovement } from "./IMovement";

/**
 * End the movement of some bodies at a second. Every other body keeps its whole one.
 *
 * Each layer is cut by itself and no value changes, so what is played up to there has the same
 * bits. The next leg lays additions anew. A cancelled addition can then have a different
 * value or rate, so the played pieces supply both at the cut.
 */
export function finishMovement(
  movement: IMovement,
  bodies: ReadonlySet<number>,
  second: number,
): IMovement {
  if (bodies.size === 0) return movement;
  const cut = (one: IAutoMovieResolvedPieces): IAutoMovieResolvedPieces | null => {
    if (!bodies.has(one.body)) return one;
    const interval = before(one.interval, second);
    if (interval === null) return null;
    return interval === one.interval ? one : cutPieces(one, interval);
  };
  const pieces = keep(movement.pieces, cut);
  const layer = (entries: readonly IAutoMovieResolvedPieces[]) =>
    entries === movement.pieces ? pieces : keep(entries, cut);
  const stated = layer(movement.stated);
  const corrections = layer(movement.corrections);
  const raised = layer(movement.raised);
  // Powers and exponentials count from the beginning of the interval, so only its end moves.
  const shorten = <Entry extends { readonly interval: IAutoMovieMotionInterval }>(one: Entry): Entry | null => {
    const interval = before(one.interval, second);
    if (interval === null) return null;
    return interval === one.interval ? one : { ...one, interval };
  };
  const led = keep(movement.led, (one) => bodies.has(one.body) ? shorten(one) : one);
  const taken = keep(movement.taken, (one) => bodies.has(one.body) && one.second >= second ? null : one);
  const masses = keep(movement.masses, (one) =>
    one.bodies.some((body) => bodies.has(body)) ? shorten(one) : one,
  );
  return pieces === movement.pieces && stated === movement.stated &&
    corrections === movement.corrections && raised === movement.raised &&
    led === movement.led && taken === movement.taken && masses === movement.masses
    ? movement
    : { ...movement, pieces, stated, corrections, raised, led, taken, masses };
}

/** Copy a layer only from the first removal or shortened interval. */
function keep<Entry>(entries: readonly Entry[], change: (one: Entry) => Entry | null): readonly Entry[] {
  let kept: Entry[] | undefined;
  for (let index = 0; index < entries.length; ++index) {
    const one = entries[index]!;
    const next = change(one);
    if (one !== next) kept ??= entries.slice(0, index);
    if (next !== null) kept?.push(next);
  }
  return kept ?? entries;
}

/** The part of a time before a second, or `null` when it begins there or later. */
function before(
  interval: IAutoMovieMotionInterval,
  second: number,
): IAutoMovieMotionInterval | null {
  if (interval.start >= second) return null;
  return interval.end <= second
    ? interval
    : { start: interval.start, end: second };
}
