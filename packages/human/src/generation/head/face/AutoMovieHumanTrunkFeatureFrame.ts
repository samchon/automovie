import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

import { humanTrunkFeatureFrameBody } from "../../../internal/trunk/trunk-feature-frame/humanTrunkFeatureFrameBody";
import { humanTrunkFeatureFrameCreate } from "../../../internal/trunk/trunk-feature-frame/humanTrunkFeatureFrameCreate";
import { humanTrunkFeatureFrameLocal } from "../../../internal/trunk/trunk-feature-frame/humanTrunkFeatureFrameLocal";
import { humanTrunkFeatureFrameMidline } from "../../../internal/trunk/trunk-feature-frame/humanTrunkFeatureFrameMidline";
import { humanTrunkFeatureFrameMirror } from "../../../internal/trunk/trunk-feature-frame/humanTrunkFeatureFrameMirror";

/**
 * The frame of a trunk feature that has its own centre: the breast, the
 * gluteal mass, the umbilicus and the spinal furrow are each built in a frame
 * of their own and merged with the trunk at a declared seam, not drawn in the
 * trunk's ring about the trunk's axis.
 *
 * A frame has an origin (the feature's centre on the wall), an outward axis
 * (the direction its height is measured along) and two in-plane axes, `up`
 * and `lateral`, so a point `p` of the body has local coordinates `(u, v, w)`
 * with `u` along `lateral`, `v` along `up` and `w` along `axis`. All vectors
 * are body-frame millimetres, forward +X, up +Y, left +Z; the right side's
 * frames are the left's reflections (rule J6).
 */
export namespace AutoMovieHumanTrunkFeatureFrame {
  /**
   * A frame from an origin, an axis and a hint of the up direction.
   *
   * @param origin The centre on the wall, mm.
   * @param axis The outward direction, any length.
   * @param up A direction the frame's up is the closest perpendicular of to the axis.
   * @returns The frame.
   */
  export function create(
    origin: AutoMovieVector3Tuple,
    axis: AutoMovieVector3Tuple,
    up: AutoMovieVector3Tuple | undefined = undefined,
  ): IAutoMovieHumanTrunkFeatureFrame.IFrame {
    return humanTrunkFeatureFrameCreate(origin, axis, up);
  }

  /**
   * The frame of a feature centred on the trunk's midline: the wall's outward
   * normal on the midline of a mirror-symmetric section is the sagittal
   * direction, forward on the front and backward on the back. The sternal
   * notch (the jugular notch over the manubrium, Gray 1918), the umbilicus (at
   * omphalion, ANSUR II) and the spinal furrow (on the spinous line) stand so.
   *
   * @param y Height of the feature's centre, mm.
   * @param place The midline's forward place at that height, mm.
   * @param side Which midline: the front's axis is forward, the back's backward.
   * @returns The frame on the midline.
   */
  export function midline(
    y: number,
    place: number,
    side: "front" | "back",
  ): IAutoMovieHumanTrunkFeatureFrame.IFrame {
    return humanTrunkFeatureFrameMidline(y, place, side);
  }

  /**
   * A body point's coordinates in a frame.
   *
   * @param frame The frame.
   * @param p A body point, mm.
   * @returns `[u, v, w]`: along lateral, up and axis, mm.
   */
  export function local(
    frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
    p: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanTrunkFeatureFrameLocal(frame, p);
  }

  /**
   * A frame's point as a body point.
   *
   * @param frame The frame.
   * @param u Along lateral, mm.
   * @param v Along up, mm.
   * @param w Along the axis, mm.
   * @returns The body point, mm.
   */
  export function body(
    frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
    u: number,
    v: number,
    w: number,
  ): AutoMovieVector3Tuple {
    return humanTrunkFeatureFrameBody(frame, u, v, w);
  }

  /**
   * A left frame reflected onto the right side (rule J6): z negated, and the
   * lateral axis negated so the frame stays right-handed.
   *
   * @param frame The left frame.
   * @returns The right frame.
   */
  export function mirror(
    frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  ): IAutoMovieHumanTrunkFeatureFrame.IFrame {
    return humanTrunkFeatureFrameMirror(frame);
  }
}
