import type { IAutoMovieAngleRange } from "@automovie/interface";

import type { MovementReach } from "./MovementReach";

/**
 * Enclose a value that turns back only at known seconds.
 *
 * Between two turns it is monotone, so its extremes lie at the ends or at a turn
 * between them, as Boost's interval `cos` splits a range into monotone parts
 * (`boost/numeric/interval/transc.hpp` of Boost 1.91.0, BSL-1.0).
 *
 * @param at The value at a film second.
 * @param start The second it begins to move; it rests before.
 * @param settled The second it has come to rest.
 * @param turns The seconds it turns back at.
 * @returns The reader of the values between two seconds.
 */
export function prepareMovementReach(
  at: (t: number) => number,
  start: number,
  settled: number,
  turns: readonly number[] = [],
): MovementReach {
  return (from: number, to: number): IAutoMovieAngleRange => {
    const first: number = Math.max(start, Math.min(from, settled));
    const last: number = Math.max(start, Math.min(to, settled));
    return prepareMovementReach.hull([
      at(first),
      at(last),
      ...turns.filter((turn): boolean => turn > first && turn < last).map(at),
    ]);
  };
}

export namespace prepareMovementReach {
  /**
   * Enclose a value known only to stay within a range.
   *
   * @param at The value at a film second.
   * @param range The range it stays within at every second.
   * @returns The reader of the values between two seconds.
   */
  export function within(
    at: (t: number) => number,
    range: IAutoMovieAngleRange,
  ): MovementReach {
    return (from: number, to: number): IAutoMovieAngleRange =>
      from === to ? hull([at(from)]) : range;
  }

  /** The least range that holds every value. */
  export function hull(values: readonly number[]): IAutoMovieAngleRange {
    return { min: Math.min(...values), max: Math.max(...values) };
  }
}
