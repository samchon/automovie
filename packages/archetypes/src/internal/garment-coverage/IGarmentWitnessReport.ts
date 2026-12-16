import type { IGarmentInterval } from "./IGarmentInterval";
import type { IGarmentWitness } from "./IGarmentWitness";

/**
 * Outward segments from required skin, cast over the maximum standoff.
 *
 * A sample passes when its first surface is the inner side of a listed panel
 * triangle aligned with the skin at its anchors, at least the minimum standoff
 * away, and no skin encloses the sample. Samples prove only their own
 * segments.
 */
export interface IGarmentWitnessReport {
  /** Skin triangles sampled at their centroids along their wound normals. */
  count: number;

  /** Samples that passed. */
  covered: number;

  /**
   * Samples that first met the inner side of skin, so another part of the body
   * encloses them. Not failures and not proof of coverage.
   */
  concealed: number;

  /** Longest edge of a sampled triangle in metres. A narrower opening can pass between samples. */
  spacing: number;

  /** Range of passing distances, or null without a passing sample. */
  gap: IGarmentInterval | null;

  /** Failed samples by ascending triangle. */
  failures: IGarmentWitness[];
}
