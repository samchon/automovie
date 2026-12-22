import type { IAutoMovieLoftParameter } from "@automovie/interface";

import * as implementation from "../../internal/surface-frame/engineLoftParameter";

/**
 * Correspondence rules that assign a phase to each point of a closed section.
 *
 * Every rule expects the polygon ordered from the front (+X) toward +Z, the
 * orientation every chain uses. One rule serves two consumers:
 *
 * - The observation fitter, which resamples a recovered section at uniform phases
 *   before projecting it onto harmonics;
 * - The generator, which assigns phases to the vertices a child chain inherits
 *   from its parent ring at a branch event.
 *
 * Using one function for both keeps fitted coefficients and inherited vertices
 * in one correspondence, so the band between an inherited ring and the next
 * generated ring connects corresponding points.
 *
 * Rules:
 *
 * - `polar`: phase is the polar angle about the chain axis, unwrapped to increase
 *   monotonically. It requires a section that is star-shaped about the axis
 *   point, which holds for limb shafts.
 * - `sagittal`: phase 0 is the front crossing of the plane `z = axis z`, phase pi
 *   is the back crossing, and each half is parameterized by its arclength. It
 *   accepts non-star sections such as the shoulder girdle, where an arm lobe
 *   leaves the torso, provided the most forward and most rearward crossings of
 *   that plane are the anatomical front and back.
 * - `arclength`: phase 0 is the same front crossing and the whole outline is
 *   parameterized by its arclength. It is the rule of chains whose bottom
 *   section is a contact of several children, such as a palm whose fingers
 *   touch: the contact point is passed twice, and a polar angle would give both
 *   passes the same phase while arclength separates them.
 */
export namespace AutoMovieGeometryLoftParameter {
  /**
   * Phase of every polygon vertex under a rule.
   *
   * Polar phases are unwrapped and monotone. Sagittal phases lie in `[0, 2pi)`
   * and wrap once at the front anchor. Evaluation of a harmonic curve is
   * periodic, so both forms address the same points.
   *
   * The rule's reference point is the polygon's area centroid, computed here
   * rather than supplied. A vertex mean would depend on how densely each
   * stretch of the outline happens to be sampled, so recovered spans of uneven
   * length would jitter the phase origin from section to section and twist the
   * correspondence; the area centroid depends only on the outline.
   *
   * @param rule Correspondence rule of the owning chain.
   * @param polygon Closed polygon `[x, z]` in mm, front-to-+Z orientation,
   *   without a repeated last point.
   * @returns Phase in radians of every polygon vertex.
   */
  export function phases(
    rule: IAutoMovieLoftParameter.Rule,
    polygon: readonly (readonly [number, number])[],
  ): number[] {
    return implementation.phases(rule, polygon);
  }

  /**
   * Area centroid `[x, z]` of a simple closed polygon in mm.
   *
   * Uses the shoelace decomposition into origin triangles. A twice-area
   * magnitude below 1e-9 squared input units falls back to the vertex mean; an
   * empty polygon returns the zero pair.
   */
  export function centroid(
    polygon: readonly (readonly [number, number])[],
  ): [number, number] {
    return implementation.centroid(polygon);
  }
}
