import type { IAutoMovieHumanDigitSector } from "@automovie/interface";

import { humanDigitSectorOf } from "../../internal/digit/digit-sector/humanDigitSectorOf";

/**
 * One sector of a digit's section: the arc between two guides, built in the
 * section's own plane by the quintic Hermite of the two guides' jets.
 *
 * A guide is a longitudinal landmark curve at a fixed phase; it owns its
 * point, its unit tangent and its curvature vector there. The sector copies
 * both ends' jets exactly (point, velocity `lambda T`, acceleration
 * `lambda^2 kappa N`, `AutoMovieHumanSeam.adopt`), so a section assembled from
 * four sectors is C2 at every guide whatever the sectors' own shape. The
 * quintic Hermite is the least-degree curve that does it
 * (`AutoMovieHumanSeam.quintic`).
 *
 * Phase runs in radians over the sector's own span, as the section's
 * control-point assembly reads it (`AutoMovieHumanSeamKnot.assemble`): the
 * velocity here is millimetres per radian.
 */
export namespace AutoMovieHumanDigitSector {
  /**
   * The sector's jet at a phase.
   *
   * @param from The guide at the sector's start.
   * @param to The guide at its end.
   * @param span Phase between the two guides, radians.
   * @param start Absolute phase of the start guide.
   * @returns A function of absolute phase giving `[p, p', p'']` per radian.
   */
  export function of(
    from: IAutoMovieHumanDigitSector.IGuide,
    to: IAutoMovieHumanDigitSector.IGuide,
    span: number,
    start: number,
  ): IAutoMovieHumanDigitSector.OfResult {
    return humanDigitSectorOf(from, to, span, start);
  }
}
