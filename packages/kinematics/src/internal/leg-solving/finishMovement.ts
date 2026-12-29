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
  const cut = (
    pieces: readonly IAutoMovieResolvedPieces[],
  ): readonly IAutoMovieResolvedPieces[] =>
    pieces.flatMap((one) => {
      const interval: IAutoMovieMotionInterval | null = bodies.has(one.body)
        ? before(one.interval, second)
        : one.interval;
      return interval === null ? [] : [interval === one.interval ? one : cutPieces(one, interval)];
    });
  // The powers and exponentials of a mass count from the begin of its time, so only the end moves.
  const shorten = <Entry extends { readonly interval: IAutoMovieMotionInterval }>(
    one: Entry,
    isCut: boolean,
  ): readonly Entry[] => {
    const interval: IAutoMovieMotionInterval | null = isCut
      ? before(one.interval, second)
      : one.interval;
    return interval === null
      ? []
      : [interval === one.interval ? one : { ...one, interval }];
  };
  return {
    ...movement,
    stated: cut(movement.stated),
    corrections: cut(movement.corrections),
    raised: cut(movement.raised),
    pieces: cut(movement.pieces),
    led: movement.led.flatMap((one) => shorten(one, bodies.has(one.body))),
    taken: movement.taken.filter(
      (one) => !bodies.has(one.body) || one.second < second,
    ),
    masses: movement.masses.flatMap((one) =>
      shorten(
        one,
        one.bodies.some((body) => bodies.has(body)),
      ),
    ),
  };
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
