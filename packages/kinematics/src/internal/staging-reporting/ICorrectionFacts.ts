import type { ICubicExcursion } from "../least-work/ICubicExcursion";
import type { IDifference } from "./IDifference";

/**
 * Raw per-cell coordinate excursions and root differences retained from a prior report so a
 * later report can reuse unchanged cubic cells and regenerate opponent causes from current holds.
 */
export interface ICorrectionFacts {
  /** Raw cubic excursion facts keyed by exact `(from, duration, tolerance, above[0..3], below[0..3])`. */
  readonly cells: ReadonlyMap<string, readonly ICubicExcursion[]>;

  /** Root difference facts keyed by exact body placements, carrier curves, interval and tolerance. */
  readonly roots: ReadonlyMap<
    string,
    readonly (IDifference & { readonly turn: number })[]
  >;
}
