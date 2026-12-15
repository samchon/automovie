import type {
  IAutoMovieHumanDigitRing,
  IAutoMovieHumanDigitSection,
} from "@automovie/interface";

import { humanDigitRingControls } from "../../internal/digit/digit-ring/humanDigitRingControls";

/**
 * A digit's section as four sectors between four guides, in the section's own
 * `[across, palmar]` plane about the bone: the radial side line, the palmar
 * midline, the ulnar side line and the dorsal midline.
 *
 * Each guide owns its point, tangent and curvature in every section it
 * crosses, so the four sectors meet C2 at the guides and the ring is one
 * chain section every consumer reads unchanged (`AutoMovieHumanSeamKnot`).
 * The side points are the tightest turn of the section, so their curvature
 * is the largest (`w / (h_p h_d)`, the ellipse's side curvature); the
 * midlines turn the least (`h w^-2` times the apex share). A sector is built
 * by the quintic Hermite of its two guides (`AutoMovieHumanDigitSector`) and
 * keeps the control points between its guides' three, so each of the four
 * sectors takes eight knot spans of the 32 and keeps four control points of
 * its own, more than the four spans the assembly needs.
 *
 * It replaces the two-half section of `AutoMovieHumanDigitSection` (a half is
 * one sector there, with the side points the only guides) when the pieces are
 * wired; the shape contract is the same.
 */
export namespace AutoMovieHumanDigitRing {
  /**
   * The ring's control points in its plane, phase `2 pi m / count` from the
   * radial side point toward the palm.
   *
   * @param shape The section's shape, mm.
   * @param count Control points, a multiple of 4 with at least 16.
   */
  export function controls(
    shape: IAutoMovieHumanDigitSection.IShape,
    count: number,
  ): IAutoMovieHumanDigitRing.ControlsResult {
    return humanDigitRingControls(shape, count);
  }
}
