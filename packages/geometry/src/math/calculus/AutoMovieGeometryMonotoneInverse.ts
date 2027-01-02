import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { prepareMonotoneInverse } from "../../internal/interpolation/prepareMonotoneInverse";

/** Invert a sampled scalar relation on one branch. */
export namespace AutoMovieGeometryMonotoneInverse {
  /** Read the input corresponding to an output in the closed sampled range. */
  export type Reader = (output: number) => IAutoMovieResult<number, IAutoMovieGeometryError, null>;

  /**
   * Snapshot at least two [input, output] pairs in traversal order.
   *
   * Each column must rise or fall strictly, independently of the other.
   * Findings give the count first, then each row's input before its output.
   * Split a reversing law into branches before choosing one to invert.
   *
   * The reader returns stored inputs at knots and rounds the inverse of the
   * straight segment once elsewhere. It refuses extrapolation. For a smooth
   * underlying inverse with second derivative bounded by M, add M h² / 8
   * to the rounding error on an output interval of width h with exact samples.
   *
   * @example
   * // A valve opens from 0 to 10 mm as pressure falls from 8 to 4 bar.
   * const valve = AutoMovieGeometryMonotoneInverse.prepare([[0, 8], [10, 4]]);
   * if (valve.success) valve.value(5); // 7.5 mm
   */
  export function prepare(
    samples: readonly (readonly [input: number, output: number])[],
  ): IAutoMovieResult<Reader, IAutoMovieGeometryError, null> {
    return prepareMonotoneInverse(samples);
  }
}
