import type {
  IAutoMovieHumanGlutealFrame,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

import * as implementation from "../internal/trunk/humanGlutealFrame";

/**
 * The gluteal mass's own frame: its centre is the buttock point on the
 * posterior wall (the hip tape's site, ANSUR II buttock height), its axis the
 * wall's outward normal turned down by `TILT`, since the buttock stands out
 * behind and overhangs the gluteal fold below it. The pelvis's ring has the
 * pelvic axis for its centre; the two are merged by the gluteal relief.
 */
export namespace AutoMovieHumanGlutealFrame {
  /** Downward tilt of the axis, radians (10 degrees). Conventional; to be read on the references' sagittal profile through the buttock point. */
  export const TILT = implementation.TILT;

  /**
   * The frame of the left buttock.
   *
   * @param input The buttock point and the wall's tangent there.
   * @returns The frame; the right buttock's is its reflection.
   */
  export function create(
    input: IAutoMovieHumanGlutealFrame.IInput,
  ): IAutoMovieHumanTrunkFeatureFrame.IFrame {
    return implementation.create(input);
  }
}
