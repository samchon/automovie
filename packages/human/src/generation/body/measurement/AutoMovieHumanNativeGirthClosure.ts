import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { humanNativeGirthClosureShift } from "../../../internal/calibration/native-girth-closure/humanNativeGirthClosureShift";
import { humanNativeGirthClosureSolve } from "../../../internal/calibration/native-girth-closure/humanNativeGirthClosureSolve";
import { humanNativeGirthClosureTape } from "../../../internal/calibration/native-girth-closure/humanNativeGirthClosureTape";

/**
 * Match a section's taut tape to a measured girth by changing its fullness.
 *
 * Supply measurements taken in the same plane and posture. For four
 * cardinal contacts, optionally split by nested medians, increasing a
 * shoulder or a median share expands the convex envelope until the layout
 * limits saturate. Plateaus can give several shifts for the same girth.
 *
 * The shift acts on the log odds of each bounded median share and conic
 * shoulder. The convex family uses native conic speed. The inverse
 * checks the resulting perimeter against the requested girth with chord
 * and tangent bounds at relative precision `sqrt(Number.EPSILON)`.
 *
 * Other layouts retain the sampled convex hull, bridging grooves.
 * Inflections and free features carry no monotonicity or precision guarantee.
 * Every section must contain its path point.
 */
export namespace AutoMovieHumanNativeGirthClosure {
  /** A section closed on a girth. */
  export interface IClosed {
    /** The scalar added to every fullness share's logit; zero when the given section already measures the girth. */
    fullness: number;

    /** The section's field vector at that fullness: every millimetre and angle field as given, the fullness shares moved. */
    values: readonly number[];

    /** The closed section's taut tape, mm. */
    tape: number;
  }

  /**
   * The taut tape of a section, mm: the perimeter of the convex hull of its outline about its path point.
   *
   * @param values The section's field vector.
   * @param layout Its layout.
   */
  export function tape(
    values: readonly number[],
    layout: IAutoMovieHumanConicSection.ILayout,
  ): number {
    return humanNativeGirthClosureTape(values, layout);
  }

  /**
   * A section's field vector with every fullness share (each median's `f`, each arc's shoulder) moved by `fullness` on its logit.
   *
   * @param values The section's field vector.
   * @param layout Its layout.
   * @param fullness The scalar added to each share's logit; zero returns a copy of the given numbers.
   */
  export function shift(
    values: readonly number[],
    layout: IAutoMovieHumanConicSection.ILayout,
    fullness: number,
  ): number[] {
    return humanNativeGirthClosureShift(values, layout, fullness);
  }

  /**
   * The section closed on a girth: the fullness at which its taut tape measures `girth`, its extremes as given.
   *
   * @param values The section's field vector, its extremes already at the site's breadth and depth.
   * @param layout Its layout.
   * @param girth The finite positive length of the taut tape in mm.
   * @throws Error for invalid geometry, an unreachable girth or failure to
   *   verify the convex solution.
   */
  export function solve(
    values: readonly number[],
    layout: IAutoMovieHumanConicSection.ILayout,
    girth: number,
  ): IClosed {
    return humanNativeGirthClosureSolve(values, layout, girth);
  }
}
