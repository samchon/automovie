import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { humanNativeGirthClosureShift } from "../../../internal/calibration/native-girth-closure/humanNativeGirthClosureShift";
import { humanNativeGirthClosureSolve } from "../../../internal/calibration/native-girth-closure/humanNativeGirthClosureSolve";
import { humanNativeGirthClosureTape } from "../../../internal/calibration/native-girth-closure/humanNativeGirthClosureTape";

/**
 * A girth closed by fullness: the section whose extremes are given takes the one fullness at which its taut tape measures a published
 * girth.
 *
 * A measurement site gives three numbers of one section: a breadth, a depth and a girth (ISO 8559-1, ANSUR II). The breadth and the depth
 * place the section's extremes. Between two extremes the conic chain still has its fullness free: each median's share `f` and each arc's
 * shoulder `rho = w / (1 + w)` for the arc's middle weight `w` (a quarter of an ellipse has `rho = sqrt(2) - 1`; Sanchez-Reyes 2011,
 * Characteristics of conic segments in Bezier form). The girth is the measure that fixes it. With the extremes held, a section of larger
 * shares contains the section of smaller ones, and of two convex curves the outer is the longer, so the tape rises with the fullness and
 * one scalar has one answer.
 *
 * The scalar moves every fullness share of the section together on its logit, `logit(share') = logit(share) + fullness`: a share stays
 * a share, two shares keep their order, and zero leaves the section as given. A conic's perimeter has no closed form, so the answer is
 * found by bisection on the tape, read as the perimeter of the convex hull of the section sampled round its path point.
 *
 * Limits: the tape is a hull, so a section with a groove is measured as a tape measures it, bridged; an inflection's share and a
 * feature's place are not fullness and stay; the section must contain its path point.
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
  export function tape(values: readonly number[], layout: IAutoMovieHumanConicSection.ILayout): number {
    return humanNativeGirthClosureTape(values, layout);
  }

  /**
   * A section's field vector with every fullness share (each median's `f`, each arc's shoulder) moved by `fullness` on its logit.
   *
   * @param values The section's field vector.
   * @param layout Its layout.
   * @param fullness The scalar added to each share's logit; zero returns a copy of the given numbers.
   */
  export function shift(values: readonly number[], layout: IAutoMovieHumanConicSection.ILayout, fullness: number): number[] {
    return humanNativeGirthClosureShift(values, layout, fullness);
  }

  /**
   * The section closed on a girth: the fullness at which its taut tape measures `girth`, its extremes as given.
   *
   * @param values The section's field vector, its extremes already at the site's breadth and depth.
   * @param layout Its layout.
   * @param girth The published girth at the site, a taut tape's length, mm.
   */
  export function solve(values: readonly number[], layout: IAutoMovieHumanConicSection.ILayout, girth: number): IClosed {
    return humanNativeGirthClosureSolve(values, layout, girth);
  }
}
