import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanCanonicalBindOf } from "../../internal/canonical-body/canonical-bind/humanCanonicalBindOf";

/**
 * Place the polygon body's bind joints in Human calibration space (+X forward,
 * +Y up, +Z left; millimetres). Every joint comes from the person's body and
 * head measures. The spine follows the straight axis from mid-hip to the neck's
 * joint with the trunk, at the skeleton law's joint heights.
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
    heels: Record<"left" | "right", AutoMovieVector3Tuple>;

    /**
     * The middle of each heel's breadth on the same rear plane, calibration
     * millimetres.
     */
    heelMiddles: Record<"left" | "right", AutoMovieVector3Tuple>;

    /**
     * Each toe's half depth at its distal pad, hallux first, calibration
     * millimetres: the radius of every joint of that toe.
     */
    toeRadii: Record<"left" | "right", readonly number[]>;

    /**
     * The middle of each foot's breadth across the metatarsal heads, on the
     * floor, calibration millimetres.
     */
    ballMiddles: Record<"left" | "right", AutoMovieVector3Tuple>;

    /** Each foot's breadth across the metatarsal heads, calibration millimetres. */
    ballBreadths: Record<"left" | "right", number>;

    /**
     * Station for the lateral ear ray relative to the head's pivot, the joint
     * between the skull and the first neck vertebra, in Human calibration
     * millimetres. The sagittal coordinate follows tragion and the height
     * follows the upper auricle.
     */
    earRayOffset: AutoMovieVector3Tuple;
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
    return humanCanonicalBindOf(params);
  }
}
