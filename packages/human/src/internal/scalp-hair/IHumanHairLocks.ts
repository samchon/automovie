import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Which lock every hair of a cut was hung in. */
export interface IHumanHairLocks {
  /** Lock of each hair. */
  readonly of: Uint32Array;

  /**
   * Side of the parts of each hair, minus one, one, or zero behind the end of a
   * part. Several parts add up, each three times the next.
   */
  readonly sides: Int8Array;

  /** One for a hair that belongs to no lock: short at the hairline, or loose. */
  readonly singles: Uint8Array;

  /** One for a hair that is gathered to a tie. */
  readonly tied: Uint8Array;

  /** Distance of each root inside the hairline, metres. */
  readonly edges: Float64Array;

  /**
   * Side of the parts of any place on the head, as in `sides`.
   *
   * @param at Place from the middle of the head, metres.
   */
  readonly side: (at: AutoMovieVector3Tuple) => number;
}
