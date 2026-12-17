import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkLandmarks,
} from "@automovie/interface";

import { HUMAN_TRUNK_LANDMARKS_ACROMION } from "../../../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_ACROMION";
import { HUMAN_TRUNK_LANDMARKS_AXILLA } from "../../../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_AXILLA";
import { HUMAN_TRUNK_LANDMARKS_BUTTOCK } from "../../../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_BUTTOCK";
import { HUMAN_TRUNK_LANDMARKS_CHEST } from "../../../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_CHEST";
import { HUMAN_TRUNK_LANDMARKS_FOLD_DROP } from "../../../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_FOLD_DROP";
import { HUMAN_TRUNK_LANDMARKS_GLENOHUMERAL } from "../../../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_GLENOHUMERAL";
import { HUMAN_TRUNK_LANDMARKS_ILIOCRISTALE } from "../../../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_ILIOCRISTALE";
import { HUMAN_TRUNK_LANDMARKS_OMPHALION } from "../../../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_OMPHALION";
import { HUMAN_TRUNK_LANDMARKS_WAIST } from "../../../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_WAIST";
import { humanTrunkLandmarksAt } from "../../../internal/trunk/trunk-landmarks/humanTrunkLandmarksAt";
import { humanTrunkLandmarksAxisAt } from "../../../internal/trunk/trunk-landmarks/humanTrunkLandmarksAxisAt";
import { humanTrunkLandmarksGlenohumeral } from "../../../internal/trunk/trunk-landmarks/humanTrunkLandmarksGlenohumeral";
import { humanTrunkLandmarksMirror } from "../../../internal/trunk/trunk-landmarks/humanTrunkLandmarksMirror";

/**
 * The trunk's landmark heights and the rules that place them from the inputs.
 *
 * Heights stand at shares of the span from the crotch (the leg law's) to
 * cervicale, each share one pooled mean of ANSUR II's women and men (Gordon
 * et al. 2014, public working databases; `docs/sources/ansur-ii-trunk-ratios.md`
 * and `ansur-ii.md`), grade measured: with the crotch at 0.4809 S and
 * cervicale at 0.8605 S, a landmark at height h over stature S has the share
 * `(h - 0.4809) / (0.8605 - 0.4809)`. No share carries a sex term.
 *
 * Three heights are solved later on the construction's own surface, so they
 * are only started here: the natural waist (by `neckToWaist`), the bust point
 * (by `shoulderToApex`) and the shoulder point's breadth (by `acrossShoulder`).
 */
export namespace AutoMovieHumanTrunkLandmarks {
  /** Buttock point (the hip tape's site): ANSUR II buttock height 0.5118 S women, 0.5054 S men. Measured. */
  export const BUTTOCK = HUMAN_TRUNK_LANDMARKS_BUTTOCK;

  /** Iliocristale: ANSUR II 0.6113 S women, 0.6044 S men. Measured. */
  export const ILIOCRISTALE = HUMAN_TRUNK_LANDMARKS_ILIOCRISTALE;

  /** Omphalion: ANSUR II 0.6017 S women, 0.6014 S men; Gray 1918 puts it 2 to 2.5 cm above the iliac tubercles. Measured. */
  export const OMPHALION = HUMAN_TRUNK_LANDMARKS_OMPHALION;

  /**
   * The natural waist's start before its solve: midway between iliocristale
   * (0.6079 S) and the tenth rib (0.6433 S pooled, ANSUR II), the ISO 8559-1
   * waist level's bony landmarks. Derived.
   */
  export const WAIST = HUMAN_TRUNK_LANDMARKS_WAIST;

  /** Chest point, the bust point's start before its solve: ANSUR II chest height 0.7194 S women, 0.7351 S men. Measured. */
  export const CHEST = HUMAN_TRUNK_LANDMARKS_CHEST;

  /** Axilla, the layer the trunk and the shoulders share: ANSUR II 0.7607 S women, 0.7567 S men. Measured. */
  export const AXILLA = HUMAN_TRUNK_LANDMARKS_AXILLA;

  /** Acromion height (the shoulder point): ANSUR II acromial height regressions at the sexes' mean statures, 0.8199 S and 0.8203 S. Derived. */
  export const ACROMION = HUMAN_TRUNK_LANDMARKS_ACROMION;

  /**
   * Historical longitudinal approximation retained for legacy consumers.
   * Active placement uses ShoulderJoint; actual AR conversion reads its
   * projection rather than combining this offset with the new generic.
   */
  export const GLENOHUMERAL = HUMAN_TRUNK_LANDMARKS_GLENOHUMERAL;

  /**
   * The inframammary fold under the bust point, a share of the span: two
   * intercostal spaces, the nipple at the fourth rib and the fold at the
   * sixth (Gray 1918), about 49 mm on a 654 mm span. Conventional.
   */
  export const FOLD_DROP = HUMAN_TRUNK_LANDMARKS_FOLD_DROP;

  /**
   * A height at a share of the crotch-to-cervicale span.
   *
   * @param crotch Crotch height, mm.
   * @param cervicale Cervicale height, mm.
   * @param share Share of the span, 0 at the crotch and 1 at cervicale.
   * @returns The height, mm.
   */
  export function at(crotch: number, cervicale: number, share: number): number {
    return humanTrunkLandmarksAt(crotch, cervicale, share);
  }

  /**
   * Population GH generic transferred through the authored shoulder frame.
   * The acromion AP prior and internal neck overlap are not measured AcrLR
   * and Acr2; ShoulderJoint names that origin/frame-transfer approximation.
   *
   * @param shoulder The shoulder point `[x, y, z]`, mm.
   * @param neck Internal overlap's left lateral support, calibration mm.
   * @param scale Calibration millimetres per publication millimetre.
   * @returns The glenohumeral centre `[x, y, z]`, mm.
   */
  export function glenohumeral(
    shoulder: Readonly< AutoMovieVector3Tuple>,
    neck: Readonly< AutoMovieVector3Tuple>,
    scale: number,
  ): AutoMovieVector3Tuple {
    return humanTrunkLandmarksGlenohumeral(shoulder, neck, scale);
  }

  /**
   * A left landmark reflected onto the right side (rule J6).
   *
   * @param p A point `[x, y, z]`, mm.
   * @returns The point with z negated.
   */
  export function mirror(
    p: Readonly< AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return humanTrunkLandmarksMirror(p);
  }

  /**
   * The column's axis at a height, interpolated between its samples and held
   * beyond them.
   *
   * @param landmarks The trunk's landmarks, of which only the axis is read.
   * @param y Height, mm.
   * @returns The axis point `[x, y, 0]`, mm.
   */
  export function axisAt(
    landmarks: Pick<IAutoMovieHumanTrunkLandmarks, "axis">,
    y: number,
  ): AutoMovieVector3Tuple {
    return humanTrunkLandmarksAxisAt(landmarks, y);
  }
}
