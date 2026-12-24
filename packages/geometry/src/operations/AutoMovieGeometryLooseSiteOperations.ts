import type { ILooseBlock as internalILooseBlock } from "../internal/loose-site/ILooseBlock";
import type { ILooseMatter as internalILooseMatter } from "../internal/loose-site/ILooseMatter";
import type { ILooseSite as internalILooseSite } from "../internal/loose-site/ILooseSite";
import type { ILooseSitePlace as internalILooseSitePlace } from "../internal/loose-site/ILooseSitePlace";
import { followLooseSite as internalFollowLooseSite } from "../internal/loose-site/followLooseSite";
import { placeLooseSite as internalPlaceLooseSite } from "../internal/loose-site/placeLooseSite";

/**
 * Sites on parts that are made of points, such as a cloth, a cord or a soft body.
 *
 * Whoever moves such a part and whoever plays its movement call these, so that a thing that
 * hangs on it is in one place for both.
 */
export namespace AutoMovieGeometryLooseSiteOperations {
  export type ILooseBlock = internalILooseBlock;
  export type ILooseMatter = internalILooseMatter;
  export type ILooseSite = internalILooseSite;
  export type ILooseSitePlace = internalILooseSitePlace;

  /** Follow a site through all that is cut, torn or joined in the part that carries it. */
  export const followLooseSite = internalFollowLooseSite;

  /** Tell where a site is and how it moves, from the places and velocities of its points. */
  export const placeLooseSite = internalPlaceLooseSite;
}
