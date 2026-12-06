import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";

/**
 * Check that two pieces meet at one queried boundary.
 *
 * Claims nothing about equivalence over the whole domain.
 */
export function createConstructionProfileJoined(
  end: readonly number[],
  start: readonly number[],
  loop: string,
): void {
  if (
    end.some(
      (value: number, k: number): boolean =>
        Math.abs(value - start[k]!) >
        32 * Number.EPSILON * Math.max(1, Math.abs(value), Math.abs(start[k]!)),
    )
  )
    AutoMovieEngineLoftAdmissionError.refuse(
      `Original loop ${loop} has a mismatched actual boundary query.`,
    );
}
