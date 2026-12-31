import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ICubicPassages } from "./ICubicPassages";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { ITraceProof } from "./ITraceProof";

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

  /** Typed findings observed while preparing or reading this source. */
  readonly findings?: () => readonly StagedFinding[];

  /** What bounds it between the seconds at which it is read, if the source itself knows. */
  readonly proof?: ITraceProof;

  /** Original coefficients on a span between cuts when the measure itself is a cubic. */
  readonly piece?: (start: number, end: number) => Float64Array | IMeasureOpen;

  /** Evaluate the same piece in local seconds, even between adjacent motion times. */
  readonly localValue?: (start: number, offset: number) => number | null;

  /** A projected change of plane can leave only an enclosure on this part of the clock. */
  readonly crossesPlane?: (start: number, end: number) => boolean;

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
   * Signs and roots in seconds from the start, or null if arithmetic cannot enclose them.
   * Only a polynomial measure between neighbouring cuts can answer this.
   */
  readonly passes?: (
    start: number,
    end: number,
    cubic: Float64Array,
    difference: number,
  ) => ICubicPassages | null;
}
