import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanChordArc,
} from "@automovie/interface";

import { humanChordArcJet } from "../../internal/loft-curves/chord-arc/humanChordArcJet";
import { humanChordArcPublished } from "../../internal/loft-curves/chord-arc/humanChordArcPublished";

/**
 * A section arc between two guide points, built in the frame of its own chord.
 *
 * The arc is the quintic Hermite curve of both ends' published jets (point,
 * unit tangent, curvature vector; rule J1), so it leaves each guide with that
 * guide's point, tangent line and curvature, plus the sector's own fullness
 * `f` times `64 xi^3 (1 - xi)^3`, which vanishes with its first and second
 * derivatives at both ends and is 1 at the middle, normal to the chord on its
 * outward side. The arc needs no common centre and no star-shaped section:
 * each sector of a section is such an arc between its two guides, and
 * the sectors merge only through the guides' jets (G2 across every guide).
 *
 * The Hermite part runs at a parameter speed equal to the chord's length, so
 * `xi` in `[0, 1]` runs the chord once. A section runs counter-clockwise in
 * its `(x, z)` chart, so the outward side of a chord is on the right of its
 * direction, `(c_z, -c_x) / |c|`.
 */
export namespace AutoMovieHumanChordArc {
  /**
   * The arc's point and its two derivatives in `xi`.
   *
   * @param a The guide the sector leaves.
   * @param b The guide the sector arrives at.
   * @param fullness The sector's bulge at its middle, mm, outward positive.
   * @param xi Place in the sector, 0 at `a` and 1 at `b`.
   * @returns `[p, p_xi, p_xixi]`.
   */
  export function jet(
    a: IAutoMovieHumanChordArc.IEnd,
    b: IAutoMovieHumanChordArc.IEnd,
    fullness: number,
    xi: number,
  ): IAutoMovieHumanChordArc.Jet {
    return humanChordArcJet(a, b, fullness, xi);
  }

  /**
   * The jet of the arc's end as the neighbour would copy it: the published
   * jet at `xi` of an arc, by arclength.
   */
  export function published(
    a: IAutoMovieHumanChordArc.IEnd,
    b: IAutoMovieHumanChordArc.IEnd,
    fullness: number,
    xi: number,
  ): IAutoMovieArcLengthJet {
    return humanChordArcPublished(a, b, fullness, xi);
  }
}
