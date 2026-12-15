import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicRecentre,
  IAutoMovieHumanConicSection,
  IAutoMovieViewAxis,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { HUMAN_F1_TRUNK_CENTRE_SCALE_SHARE } from "../../internal/trunk/f1-trunk-centre/HUMAN_F1_TRUNK_CENTRE_SCALE_SHARE";
import { humanF1TrunkCentreCentroid } from "../../internal/trunk/f1-trunk-centre/humanF1TrunkCentreCentroid";
import { humanF1TrunkCentreLine } from "../../internal/trunk/f1-trunk-centre/humanF1TrunkCentreLine";
import { humanF1TrunkCentreRecentre } from "../../internal/trunk/f1-trunk-centre/humanF1TrunkCentreRecentre";

/**
 * f1's trunk about its own centre line (the Human skill's step 2, Re-base, and Centres Before Curves, steps 2 and 3): the line its
 * sections are centred on, and the stored wall re-expressed about it. Nothing builds from this module yet; it is the converted family the
 * re-base switches in together with its dependents.
 *
 * Today's path is the figure's vertical authoring axis. Each section's own centre is the centroid of its area, the one point a uniform
 * scale of the section leaves still and the mean position of everything the section encloses; on f1 it stands 16 to 41 mm in front of
 * the authoring axis from the pelvis to the waist, behind it at the shoulders and the neck (-17 mm at station 646) and 19 to 38 mm in
 * front through the head. The centre line is those centroids averaged along the path by a Gaussian of half the family's mean guide
 * reach, then drawn as the natural cubic through the knots, which is twice differentiable.
 *
 * The scale is measured (the reference conic family's trunk-centre study, every half millimetre of the wall): at the whole mean
 * reach (105 mm) the line passes the neck by, and the shoulders' sections read worse than about the authoring axis (least star-shape
 * margin 0.433 against 0.456, greatest chord ratio between uniform phases 6.76 against 6.00); at half of it every worst reading improves
 * (0.483, 5.25, and the least ratio of back reach to front reach 0.671 against 0.343); at a quarter the margin gains 0.02 more and the
 * reach ratio 0.16, while the line's greatest slope doubles (0.32 to 0.61 mm a millimetre) and its bend doubles (6.8 to 14.7 per metre),
 * and every line of constant phase, a mesh column or a net's column, slants across the skin by that slope.
 *
 * The line moves the origin along `u` only: the trunk stands on its median line, where `AutoMovieHumanConicRecentre.shift` admits no
 * other move, and the section planes are not changed.
 */
export namespace AutoMovieHumanF1TrunkCentre {
  /**
   * A family re-expressed about a centre line.
   */
  export interface IRecentred {
    /** The origin line's shift from the base path at each knot, in the section chart, mm. */
    line: IAutoMovieHumanConicRecentre.ILine;

    /** The family's own station knots, mm. */
    knots: readonly number[];

    /** The family's own layout. */
    layout: IAutoMovieHumanConicSection.ILayout;

    /** Knot values by section field then knot, about the origin line. */
    values: number[][];

    /** The base path with its origin on the line, every section plane and chart direction kept. */
    axis: IAutoMovieViewAxis.IAxis;
  }

  /**
   * The centre line's smoothing scale as a share of the family's mean guide reach.
   *
   * Half: the least smoothing at which no worst reading of f1's sections is lost to the line passing a narrow stretch by (the namespace's
   * measurement). A share of the family's own size, so a larger person's line is smoothed over more of her path.
   */
  export const SCALE_SHARE = HUMAN_F1_TRUNK_CENTRE_SCALE_SHARE;

  /**
   * The centroid of a section's area in its chart, `[u, v]` mm about the point the section is charted about.
   *
   * In polar form about that point the area is `A = (1/2) integral r^2 dt` and its first moments are `(1/3) integral r^3 cos t dt` and
   * `(1/3) integral r^3 sin t dt` (the triangle from the origin to an element of the boundary has area `r^2 dt / 2` and its centroid at
   * two thirds of `r`), integrated by the trapezoid rule over uniform phases, which converges fast on a periodic integrand.
   */
  export function centroid(section: IAutoMovieViewChain.ISection): [number, number] {
    return humanF1TrunkCentreCentroid(section);
  }

  /**
   * A family's centre line as its shift from the family's path at each knot: the sections' area centroids, averaged along the path by
   * a Gaussian of `share` of the family's mean guide reach over the knots (each weighted by the stretch of path it stands for), to a
   * hundredth of a millimetre, the precision the family's own knot values are stored at. A family on its median line keeps `v = 0`.
   */
  export function line(family: IAutoMovieHumanConicLoft.IFamily | undefined = undefined, share?: number): IAutoMovieHumanConicRecentre.ILine {
    return humanF1TrunkCentreLine(family, share);
  }

  /**
   * A family re-expressed about a centre line: its knot values by `AutoMovieHumanConicRecentre.shift`, which admits both sections at
   * every knot and every middle and refuses a move the section model cannot make, and its path by
   * `AutoMovieHumanConicRecentre.axis`. The wall is the stored wall: the same world points at every station, because the natural cubic is
   * linear in its knot values. A closed tip and the reliefs are not carried: a tip shrinks about the path point and a relief's window is
   * a rectangle of the chart, so both are laid again on this wall.
   */
  export function recentre(family: IAutoMovieHumanConicLoft.IFamily | undefined = undefined, origin?: IAutoMovieHumanConicRecentre.ILine): IRecentred {
    return humanF1TrunkCentreRecentre(family, origin);
  }
}
