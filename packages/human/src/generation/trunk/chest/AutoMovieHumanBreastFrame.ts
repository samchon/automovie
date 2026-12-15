import type {
  IAutoMovieHumanBreastFrame,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

import { HUMAN_BREAST_FRAME_TILT } from "../../../internal/chest/breast-frame/HUMAN_BREAST_FRAME_TILT";
import { humanBreastFrameCreate } from "../../../internal/chest/breast-frame/humanBreastFrameCreate";
import type { IHumanBreastFrameParams } from "../../../internal/trunk-connections/breast-geometry/IHumanBreastFrameParams";

/**
 * The breast's own frame: its centre is the bust point on the chest wall, not
 * the trunk's axis, and its axis is the wall's outward normal turned down by
 * `TILT`, so the lower pole overhangs the inframammary fold and the fold can
 * form under it. The up axis is the body's, taken perpendicular to the axis.
 *
 * This is the centre the breast's own piece is built about; the thorax's
 * ring has the thoracic axis for its centre, and the two are merged by the
 * breast's relief window.
 */
export namespace AutoMovieHumanBreastFrame {
  /**
   * Downward tilt of the axis, radians (20 degrees): a breast stands off the
   * chest wall along a direction between the wall's normal and gravity's, and
   * its lower pole overhangs the fold. Conventional; to be read on the
   * references' sagittal profile through the bust point.
   */
  export const TILT = HUMAN_BREAST_FRAME_TILT;

  /**
   * The frame of the left breast.
   *
   * @param input The bust point and the wall's tangent there.
   * @returns The frame; the right breast's is its reflection.
   */
  export function create(
    input: IAutoMovieHumanBreastFrame.IInput,
    params?: IHumanBreastFrameParams,
  ): IAutoMovieHumanTrunkFeatureFrame.IFrame {
    return humanBreastFrameCreate(input, params);
  }
}
