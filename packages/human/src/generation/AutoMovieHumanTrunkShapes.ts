import type {
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkShapes,
} from "@automovie/interface";

import * as implementation from "../internal/trunk/humanTrunkShapes";

/**
 * The trunk's section shapes at its landmark stations: depth over breadth,
 * the front's share of the depth, the forward place of the widest point and
 * the squareness of both quadrants, one set per station, shared by every
 * person. A tape's half width is solved on the section at its site, so the
 * shape here holds only proportions.
 *
 * Source and grade. Depth over breadth at the waist and the buttock is ANSUR
 * II's pooled waist depth over breadth (0.709 women, 0.727 men, mean 0.718)
 * and buttock depth over hip breadth (0.658, 0.710, mean 0.684); measured
 * (`docs/sources/ansur-ii.md`). Every other value is the median of the four
 * reference bodies' closed horizontal loops at the station's share of their
 * crotch-to-cervicale span, read by `packages/human/.shots/claude-trunk/scratch/measure.ts` (a local, untracked reading of the ignored reference curve packs); each is fitted, flagged, with its spread in
 * `docs/anatomy/trunk.md`. At the bust and the axilla the women's front
 * quadrant carries the breasts, so the chest wall takes the men's values and
 * the breasts are their own relief.
 */
export namespace AutoMovieHumanTrunkShapes {
  /** At the crotch ring, before its fold: read at 0.073 of the span; the squareness of the buttock's. */
  export const CROTCH = implementation.CROTCH;

  /** Half width at the crotch over the buttock's: median 1.066, held out 1.040 to 1.097. Fitted, flagged. */
  export const CROTCH_WIDTH = implementation.CROTCH_WIDTH;

  /** At the buttock point; the buttock relief adds what the depth ratio's 0.684 needs over the base's. */
  export const BUTTOCK = implementation.BUTTOCK;

  /** At the high hip, read at 0.250 of the span. */
  export const HIGH_HIP = implementation.HIGH_HIP;

  /** At the natural waist, read at 0.381; the depth ratio ANSUR II's. */
  export const WAIST = implementation.WAIST;

  /** At the inframammary fold, read at 0.550. */
  export const FOLD = implementation.FOLD;

  /** At the bust point: the chest wall, the men's, read at 0.649. */
  export const BUST = implementation.BUST;

  /** At the axilla, the trunk's top, read at 0.700. */
  export const AXILLA = implementation.AXILLA;

  /** Half width at the axilla over the bust's: median 1.042, held out 1.039 to 1.061. Fitted, flagged. */
  export const AXILLA_WIDTH = implementation.AXILLA_WIDTH;

  /**
   * At the shoulder point: the front and back midlines' places and the widest
   * point's as shares of stature, and the squareness, read at 0.894 of the
   * span (m1 and m2; the women's loops there are open). Fitted, flagged.
   */
  export const SHOULDER = implementation.SHOULDER;

  /**
   * A key from a shape.
   *
   * @param y Height of the station, mm.
   * @param width Half width at the station, mm.
   * @param shape The station's shape.
   * @param stature Stature in calibration millimetres.
   * @param anterior Lateral share of the anterior axillary guide.
   * @returns The key.
   */
  export function key(
    y: number,
    width: number,
    shape: IAutoMovieHumanTrunkShapes.IShape,
    stature: number,
    anterior: number,
  ): IAutoMovieHumanTrunkKey {
    return implementation.key(y, width, shape, stature, anterior);
  }
}
