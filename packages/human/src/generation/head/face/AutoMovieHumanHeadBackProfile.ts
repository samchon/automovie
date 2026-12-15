import type { IAutoMovieHumanHeadBackProfile } from "@automovie/interface";

import { humanHeadBackProfileAt } from "../../../internal/head/head-back-profile/humanHeadBackProfileAt";

/**
 * The head's analytic median back authoring profile B: forward place on the
 * back midline at a height, from the neck ring to the vertex.
 *
 * Over the retained horizontal-tangent reference it is an ellipse reaching
 * the vertex. Under it one quintic Hermite span runs down to the neck ring's
 * back, taking the reference's template jet (place, a level tangent,
 * curvature `reach / top^2`) and the ring's from the neck (its place and
 * slope; the neck's chain publishes no station curvature, so the seam with it
 * is G1 and the span starts straight). The template is C2 through that
 * reference; its Y derivative is singular at the crown pole. The emitted
 * original curve is prepared separately by the engine. HeadCaliper closes
 * its maximum g-to-posterior chord; that point need not be the template's
 * horizontal tangent. A vault share held at a floor under the reference had
 * left a corner there, the skin's back
 * stepping forward 27 mm in 30 mm and then out again to the neck, which read
 * as a ring round the back of the head.
 */
export namespace AutoMovieHumanHeadBackProfile {
  /**
   * Forward place of the back midline at a height.
   *
   * @param p The profile's owners.
   * @param y Height.
   */
  export function at(
    p: IAutoMovieHumanHeadBackProfile.IProfile,
    y: number,
  ): number {
    return humanHeadBackProfileAt(p, y);
  }
}
