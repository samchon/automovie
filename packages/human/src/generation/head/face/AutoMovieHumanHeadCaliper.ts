import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { humanHeadCaliperClose } from "../../../internal/head/head-caliper/humanHeadCaliperClose";

/**
 * The retained posterior shape's reach closes the maximum cranial caliper, not
 * just the chord at its horizontal-tangent reference height.
 */
export namespace AutoMovieHumanHeadCaliper {
  /**
   * Close L on the actual posterior cranial source after tragion placement. The
   * domain runs from that retained cranial-base station to the crown; it
   * excludes the neck but is a construction region, not an anatomical boundary
   * equation supplied by the caliper protocol. Numerical roots are candidates,
   * not an interval certificate.
   */
  export function close(
    plan: IAutoMovieHumanHeadLayout,
    bottom?: number,
    faceExponent?: number,
  ): IAutoMovieHumanHeadLayout {
    return humanHeadCaliperClose(plan, bottom, faceExponent);
  }
}
