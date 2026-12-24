import type { ITimingPieces } from "./ITimingPieces";
import { JERK_CLOSENESS } from "./JERK_CLOSENESS";

/**
 * The first second between begin and end at which the acceleration of a course steps, or
 * `null`.
 *
 * Pieces that were written through places and speeds have small steps between them. They
 * count as errors of the fit.
 */
export function findStep(
  { times, coefficients }: Pick<ITimingPieces, "times" | "coefficients">,
): number | null {
  const ends: readonly (readonly [number, number])[] = times.slice(1).map(
    (to: number, piece: number): readonly [number, number] => {
      const first: number = 2 * coefficients[4 * piece + 2];
      return [
        first,
        first + 6 * (to - times[piece]) * coefficients[4 * piece + 3],
      ];
    },
  );
  const greatest: number = ends.reduce(
    (most: number, [first, last]): number =>
      Math.max(most, Math.abs(first), Math.abs(last)),
    0,
  );
  const piece: number = ends.findIndex((
    [first]: readonly [number, number],
    at: number,
  ): boolean =>
    at > 0 && Math.abs(first - ends[at - 1][1]) > JERK_CLOSENESS * greatest);
  return piece < 0 ? null : times[piece];
}
