import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

/**
 * One realized variant surface sampled at a non-zero parameter perturbation
 * `step`, used to project a Mode-B shape basis component `B_k` onto the fixed
 * master topology by material-coordinate correspondence (#5154).
 */
export interface IHumanModeBSampleVariant {
  /** Basis component name. */
  readonly name: string;

  /**
   * Non-zero parameter perturbation step used to generate this variant; basis
   * deltas divide `(P_variant - P_master)` by `step`.
   */
  readonly step: number;

  /** Variant rest vertex positions in metres, packed `[x, y, z, ...]`. */
  readonly positions: ArrayLike<number>;

  /** Variant triangle indices, three per triangle. */
  readonly indices: ArrayLike<number>;

  /**
   * Variant per-vertex material coordinates `[owner, station, phase]`, with
   * stations normalized into `[0, 1]` per owner as emitted by skin preparation.
   */
  readonly coordinates: ArrayLike<number>;

  /** Variant owner surface names by owner index. */
  readonly owners: readonly string[];

  /**
   * Optional variant segment rest frames (millimetres) used to derive linear
   * `jointDeltas` against the master's neutral segment frames.
   */
  readonly frames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
}
