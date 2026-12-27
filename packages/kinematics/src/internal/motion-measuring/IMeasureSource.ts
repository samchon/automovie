import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
} from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";

/** One measure of one motion, ready to be read. All its numbers are in `unit`. */
export interface IMeasureSource {
  readonly unit: AutoMovieStagingUnit;

  /** Seconds at which something that it reads is not smooth, in any order. */
  readonly cuts: readonly number[];

  /**
   * Bound it over a span between two neighbouring cuts.
   *
   * @param before The part that ends where this one begins, for a measure that follows a
   * turn or adds up, or `null` where nothing is known there.
   */
  readonly enclose: (
    start: number,
    end: number,
    before: IMeasureRange | null,
  ) => IMeasureRange | IMeasureOpen;

  /** Read it at one second and side. */
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IMeasureRange | IMeasureOpen;

  /**
   * The least and the greatest difference to a cubic over a span, given by its four
   * coefficients from the begin of the span on. Present where the measure is a cubic
   * itself. The difference is then as narrow as the measure follows the bound.
   */
  readonly less?: (
    start: number,
    end: number,
    cubic: Float64Array,
  ) => readonly [number, number];

  /**
   * The seconds inside a span between two neighbouring cuts at which its difference to such a
   * cubic is a number. Present where the measure is a cubic itself.
   */
  readonly passes?: (
    start: number,
    end: number,
    cubic: Float64Array,
    difference: number,
  ) => readonly number[];
}
