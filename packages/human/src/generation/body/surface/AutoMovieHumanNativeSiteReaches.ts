import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { humanNativeSiteReachesExtreme } from "../../../internal/calibration/native-site-reaches/humanNativeSiteReachesExtreme";
import { humanNativeSiteReachesSplit } from "../../../internal/calibration/native-site-reaches/humanNativeSiteReachesSplit";
import { humanNativeSiteReachesTissue } from "../../../internal/calibration/native-site-reaches/humanNativeSiteReachesTissue";

/**
 * A measurement site's four reaches about a stated centre, and how tissue and bone move them.
 *
 * A section's size at a site is four numbers, not two: how far the skin reaches forward, backward and to either side of the point where
 * the skeleton crosses the section's plane. A published depth and breadth give their sums; where each is split is a share of the part's
 * own form (a trunk's front share of its depth, a limb's lateral share of its breadth). Written about the skeleton's point, a change of
 * tissue then moves the skin and leaves that point, and a bony breadth, where one is published (the humeral and femoral epicondyles, the
 * styloids, the malleoli, the iliac crests, the acromia), stays out of the tissue's ratio altogether: `reach' = bone + ratio (reach -
 * bone)`.
 *
 * The law moves a section's extremes, never its points one by one. An extreme's own coordinate follows its side's reach; its coordinate
 * across follows the mean of the two reaches across it; shares and shoulders are ratios along one line and are carried as they are (the
 * limb law's rule, here about the centre instead of the path point). The chain rebuilt on the moved extremes is a conic chain like the
 * first, so no crease is drawn where two sides' ratios differ.
 */
export namespace AutoMovieHumanNativeSiteReaches {
  /** A section's four reaches from its centre, mm, each positive. */
  export interface IReaches {
    /** Along `+u`. */
    front: number;

    /** Along `-u`. */
    back: number;

    /** Along `+v`. */
    lateral: number;

    /** Along `-v`. */
    medial: number;
  }

  /** Where a depth and a breadth are split about the centre, each a share in (0, 1). */
  export interface IShares {
    /** The share of the depth that lies along `+u` of the centre. */
    front: number;

    /** The share of the breadth that lies along `+v` of the centre. */
    lateral: number;
  }

  /**
   * The four reaches of a published depth and breadth, mm, split by the site's shares.
   *
   * @param depth The section's whole extent along `u`, mm.
   * @param breadth Its whole extent along `v`, mm.
   * @param shares The split about the centre.
   */
  export function split(
    depth: number,
    breadth: number,
    shares: IShares,
  ): IReaches {
    return humanNativeSiteReachesSplit(depth, breadth, shares);
  }

  /**
   * The reaches after a change of tissue: each is its bony part plus the tissue's ratio times the rest.
   *
   * @param reaches The reaches before, mm.
   * @param bone The bony part of each reach, mm, zero where no bony breadth is published and at most the reach.
   * @param ratio The tissue's ratio, 1 for none.
   */
  export function tissue(
    reaches: IReaches,
    bone: IReaches,
    ratio: number,
  ): IReaches {
    return humanNativeSiteReachesTissue(reaches, bone, ratio);
  }

  /**
   * An extreme of a section moved from one set of reaches to another about the centre.
   *
   * @param point The extreme, a chart point, mm.
   * @param kind `u` for a front or back extreme, `v` for a side extreme.
   * @param centre The centre the reaches are measured from, a chart point, mm.
   * @param from The reaches the extreme was laid at.
   * @param to The reaches it is carried to.
   */
  export function extreme(
    point: AutoMovieVector2Tuple,
    kind: "u" | "v",
    centre: AutoMovieVector2Tuple,
    from: IReaches,
    to: IReaches,
  ): AutoMovieVector2Tuple {
    return humanNativeSiteReachesExtreme(point, kind, centre, from, to);
  }
}
