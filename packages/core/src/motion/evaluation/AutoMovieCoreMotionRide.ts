import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionRide,
} from "@automovie/interface";

import { ridePrepareBase } from "../../internal/motion-ride/ridePrepareBase";

/**
 * Place a carried base on a moving site and compute its balance lean.
 */
export namespace AutoMovieCoreMotionRide {
  /**
   * Prepare a root at a fixed pose in the site's frame.
   *
   * The world root composes the site frame with the seat-relative offset.
   * This is Drake's `RigidTransform::operator*` at `a09e1934c7ef` in
   * `math/rigid_transform.h`.
   *
   * The lean tips world up toward the site's horizontal acceleration
   * `a_h` by the inverted pendulum angle `share * atan(|a_h| / gravity)`.
   * Apply the lean separately to the carried body.
   *
   * @param props Site-relative offset in metres, response share and gravity in
   *   metres per second squared.
   * @returns A reader of the site's world frame and acceleration at one
   *   second on its source clock. The lean angle is in degrees.
   */
  export function prepareBase(
    props: Omit<IAutoMovieMotionRide.IBase, "site">,
  ): (site: IAutoMovieMotionFrameSample) => IAutoMovieMotionRide.IResult {
    return ridePrepareBase(props);
  }
}
