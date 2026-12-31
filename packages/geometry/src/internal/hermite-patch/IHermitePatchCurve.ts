import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One sampled border curve shared by adjacent bicubic Hermite-Coons patches. */
export interface IHermitePatchCurve {
  readonly positions: readonly AutoMovieVector3Tuple[];
  /**
   * Transverse derivative along the patch direction leaving this curve (same units as positions).
   * Both incident patches read the same vector (negated on the opposite side) so smooth seams stay G1,
   * provided it agrees with the crossing curves at both ends. Without it each patch uses the chord to
   * its own opposite side, and the seam keeps whatever angle those chords make.
   */
  readonly tangents?: readonly AutoMovieVector3Tuple[];
  /** Declared sharp fold: smooth cross-seam dihedral checks exclude this curve. */
  readonly crease?: boolean;
  /** Independent contact margin: vertices on this curve never weld to another margin. */
  readonly independentMargin?: boolean;
}
