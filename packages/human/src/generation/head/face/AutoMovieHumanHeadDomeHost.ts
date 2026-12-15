import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadDomeHost,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadDomeHostAttachment } from "../../../internal/head/head-dome-host/humanHeadDomeHostAttachment";
import { humanHeadDomeHostContact } from "../../../internal/head/head-dome-host/humanHeadDomeHostContact";
import { humanHeadDomeHostRadius } from "../../../internal/head/head-dome-host/humanHeadDomeHostRadius";

/**
 * Original material plane, regular contact and transverse curvature for
 * regional caps.
 */
export namespace AutoMovieHumanHeadDomeHost {
  /**
   * Original transverse curvature in the supplied query point's radial
   * direction.
   *
   * @param host Actual parent source, original station, plane and supplied
   *   query point.
   * @returns Native transverse radius in calibration mm.
   */
  export function radius(host: IAutoMovieHumanHeadDomeHost.IHost): number {
    return humanHeadDomeHostRadius(host);
  }

  /**
   * Locate a supplied placement point in the original source's parallel planes.
   *
   * @param parent Identical original parent source.
   * @param point World placement point, calibration mm, which may lie off the
   *   parent surface.
   * @returns Complete parent-plane datum in its own physical source station
   *   clock.
   */
  export function attachment(
    parent: IAutoMovieViewPart,
    point: AutoMovieVector3Tuple,
  ): IAutoMovieHumanHeadDomeHost.IHost {
    return humanHeadDomeHostAttachment(parent, point);
  }

  /**
   * First bracketed regular contact of the unchanged nominal cap axis and its
   * original material parent.
   */
  export function contact(
    parent: IAutoMovieViewPart,
    dome: Omit<IAutoMovieHumanHeadDome.IDome, "host">,
  ): IAutoMovieHumanHeadDomeHost.IHost {
    return humanHeadDomeHostContact(parent, dome);
  }
}
