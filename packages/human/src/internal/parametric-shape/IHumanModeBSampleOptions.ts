import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

/**
 * Optional configuration when sampling realized variant meshes onto a fixed
 * master topology as Mode-B shape basis components (#5154).
 */
export interface IHumanModeBSampleOptions {
  /**
   * Minimum displacement magnitude in metres per unit weight retained in a
   * sparse basis entry. Defaults to `1e-5` m (MPFB2 `SIGNIFICANT_SHIFT_MINIMUM`).
   */
  readonly threshold?: number;

  /**
   * Optional neutral master segment frames (millimetres) used to derive linear
   * `jointDeltas` whenever a variant supplies `frames`.
   */
  readonly masterFrames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
}
