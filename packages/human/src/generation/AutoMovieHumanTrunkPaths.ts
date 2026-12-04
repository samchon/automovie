import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import * as implementation from "../internal/trunk/humanTrunkPaths";

/**
 * The trunk's path inputs read on the construction's own surface, by their
 * ISO 8559-1 definitions (`docs/sources/iso-8559-1-2017-landmarks.md`): each
 * a tape taut over the skin between its landmarks in the plane they and the
 * tape's outward direction span, so it bridges hollows. The construction
 * bisects the landmark each path owns until the path reads its input.
 */
export namespace AutoMovieHumanTrunkPaths {
  /**
   * Length of a tape taut from a to b over points, bridging hollows, on the
   * side `out` points to: the hull chain between the two ends in the plane
   * of the chord and `out`.
   */
  export function taut(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    out: AutoMovieVector3Tuple,
    points: readonly AutoMovieVector3Tuple[],
  ): number {
    return implementation.taut(a, b, out, points);
  }

  /**
   * ISO 8559-1 5.4.5, back neck point to waist: down the back's median skin
   * from cervicale to the waist level.
   */
  export function backNeckToWaist(
    column: IAutoMovieHumanTrunkColumn.IColumn,
    waist: number,
    cervicale: AutoMovieVector3Tuple,
  ): number {
    return implementation.backNeckToWaist(column, waist, cervicale);
  }

  /** The skin point of a section at a lateral place, front (phases 0 to L) or back (L to S), reliefs included. */
  export function point(
    s: IAutoMovieHumanTrunkSection,
    reliefs: readonly IAutoMovieLoftRelief[],
    z: number,
    side: IAutoMovieHumanTrunkQuadrant.Side,
    controls: number[] | undefined = undefined,
  ): AutoMovieVector3Tuple {
    return implementation.point(s, reliefs, z, side, controls);
  }

  /**
   * ISO 8559-1 5.4.10, side neck point to bust point: taut over the front of
   * the skin in the plane of the two points and the forward direction.
   */
  export function sideNeckToBust(
    column: IAutoMovieHumanTrunkColumn.IColumn,
    reliefs: readonly IAutoMovieLoftRelief[],
    neck: AutoMovieVector3Tuple,
    bust: AutoMovieVector3Tuple,
  ): number {
    return implementation.sideNeckToBust(column, reliefs, neck, bust);
  }

  /**
   * ISO 8559-1 5.4.3, across back shoulder width: shoulder point through the
   * back neck point to shoulder point, taut over the back in their plane.
   */
  export function acrossBack(
    column: IAutoMovieHumanTrunkColumn.IColumn,
    shoulder: AutoMovieVector3Tuple,
    cervicale: AutoMovieVector3Tuple,
  ): number {
    return implementation.acrossBack(column, shoulder, cervicale);
  }

  /**
   * ISO 8559-1 5.4.7, across front width: between the anterior axillary fold
   * points over the front of the section at the axilla, taut.
   */
  export function acrossFront(
    s: IAutoMovieHumanTrunkSection,
    reliefs: readonly IAutoMovieLoftRelief[],
  ): number {
    return implementation.acrossFront(s, reliefs);
  }
}
