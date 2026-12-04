import type {
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import * as implementation from "../internal/canonical-body/humanCanonicalBind";
import type { Vec3 } from "../internal/canonical-body/humanCanonicalBind";

/**
 * Place the stock polygon body's bind joints in Human calibration space (+X
 * forward, +Y up, +Z left; millimetres). Limb rest, shoulder support, and the head
 * and neck landmarks come from the corresponding Human placement laws. The stock
 * spine follows the straight axis from mid-hip to neck base at the skeleton law's
 * joint heights.
 */
export namespace AutoMovieHumanCanonicalBind {
  /**
   * Bind bones, calibration stature, rear foot planes and the ear ray offset
   * in Human calibration axes.
   */
  export interface IOutput {
    /**
     * Bind joint centres and leaf tips in millimetres, ordered parent before
     * child.
     */
    bones: IAutoMovieHumanCalibrationBone[];

    /**
     * Calibration stature in millimetres used by canonical preparation to scale
     * the rest geometry.
     */
    stature: number;

    /**
     * Rear foot plane points for the left and right foot in calibration
     * millimetres. Each point is at floor level and uses the transverse station of
     * that foot's hallux-tip prior.
     */
    heels: Record<"left" | "right", Vec3>;

    /**
     * Station for the lateral ear ray relative to the head's tragion-level
     * pivot, in Human calibration millimetres. The sagittal coordinate
     * follows tragion and the height follows the upper auricle.
     */
    earRayOffset: Vec3;
  }

  /**
   * Place the stock bind skeleton, heel planes and ear ray station from Human
   * measurements. The calibration frame has +X forward, +Y up and +Z left.
   * Canonical preparation carries the heel with the ankle and the ear ray
   * station with the head pivot.
   *
   * @param params Human body measurements and shape parameters shared with the
   * placement laws.
   * @returns Parent-first bind bones, stature, two heel-plane points and the
   * ear ray offset, all in Human calibration millimetres.
   */
  export function of(params: IAutoMovieHumanParameters): IOutput {
    return implementation.of(params);
  }
}
