import type {
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkShapes,
} from "@automovie/interface";

import { HUMAN_TRUNK_SHAPES_AXILLA } from "../../../internal/trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_AXILLA";
import { HUMAN_TRUNK_SHAPES_AXILLA_WIDTH } from "../../../internal/trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_AXILLA_WIDTH";
import { HUMAN_TRUNK_SHAPES_BUST } from "../../../internal/trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_BUST";
import { HUMAN_TRUNK_SHAPES_BUTTOCK } from "../../../internal/trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_BUTTOCK";
import { HUMAN_TRUNK_SHAPES_CROTCH } from "../../../internal/trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_CROTCH";
import { HUMAN_TRUNK_SHAPES_CROTCH_WIDTH } from "../../../internal/trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_CROTCH_WIDTH";
import { HUMAN_TRUNK_SHAPES_FOLD } from "../../../internal/trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_FOLD";
import { HUMAN_TRUNK_SHAPES_HIGH_HIP } from "../../../internal/trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_HIGH_HIP";
import { HUMAN_TRUNK_SHAPES_SHOULDER } from "../../../internal/trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_SHOULDER";
import { HUMAN_TRUNK_SHAPES_WAIST } from "../../../internal/trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_WAIST";
import { humanTrunkShapesKey } from "../../../internal/trunk/trunk-shapes/humanTrunkShapesKey";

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
 * (`docs/sources/ansur-ii.md`). Every other value is the mean of MakeHuman's
 * average woman and man on the hull of their level section at the station's
 * share of their crotch-to-neck span, without the arms below the shoulder
 * (`src/executable/convertHumanBodyShape.ts`). At the bust the woman's front
 * quadrant carries the breasts, so the chest wall takes the man's values and
 * the breasts are their own relief.
 */
export namespace AutoMovieHumanTrunkShapes {
  /** At the crotch ring, before its fold. */
  export const CROTCH = HUMAN_TRUNK_SHAPES_CROTCH;

  /** Half width at the crotch over the buttock's. */
  export const CROTCH_WIDTH = HUMAN_TRUNK_SHAPES_CROTCH_WIDTH;

  /** At the buttock point; the depth ratio ANSUR II's, the buttock relief adding what it needs over the base's. */
  export const BUTTOCK = HUMAN_TRUNK_SHAPES_BUTTOCK;

  /** At the high hip, midway between the buttock point and the waist. */
  export const HIGH_HIP = HUMAN_TRUNK_SHAPES_HIGH_HIP;

  /** At the natural waist; the depth ratio ANSUR II's. */
  export const WAIST = HUMAN_TRUNK_SHAPES_WAIST;

  /** At the inframammary fold. */
  export const FOLD = HUMAN_TRUNK_SHAPES_FOLD;

  /** At the bust point: the chest wall, the man's. */
  export const BUST = HUMAN_TRUNK_SHAPES_BUST;

  /** At the axilla, the trunk's top. */
  export const AXILLA = HUMAN_TRUNK_SHAPES_AXILLA;

  /** Half width at the axilla over the bust's. */
  export const AXILLA_WIDTH = HUMAN_TRUNK_SHAPES_AXILLA_WIDTH;

  /**
   * At the shoulder point, with the arms: the front, the back and the widest
   * point's places as shares of stature, and the squareness.
   */
  export const SHOULDER = HUMAN_TRUNK_SHAPES_SHOULDER;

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
    return humanTrunkShapesKey(y, width, shape, stature, anterior);
  }
}
