import type {
  IAutoMovieHumanTrunkSection,
  IAutoMovieHumanTrunkTapes,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import * as implementation from "../internal/trunk/humanTrunkTapes";

/**
 * The trunk's tapes, each solved on the hull of the section it wraps at its
 * site (generalization.md, Tapes): a tape is the perimeter of the convex
 * hull of the section's horizontal projection, reliefs included, which is
 * what a tape stretched round the body measures, and a site's half width is
 * bisected until that perimeter is the tape.
 */
export namespace AutoMovieHumanTrunkTapes {
  /** Phases a girth samples. */
  export const PHASES = implementation.PHASES;

  /** Bisections of a half width. */
  export const STEPS = implementation.STEPS;

  /**
   * A section's points in its plane `[x, z]`, the reliefs that reach its
   * height moving them along their axes.
   */
  export function points(
    s: IAutoMovieHumanTrunkSection,
    reliefs: readonly IAutoMovieLoftRelief[],
    count: number | undefined = undefined,
  ): IAutoMovieHumanTrunkTapes.PointsResult {
    return implementation.points(s, reliefs, count);
  }

  /** Hull perimeter of planar points. */
  export function hull(points: IAutoMovieHumanTrunkTapes.HullPoints): number {
    return implementation.hull(points);
  }

  /**
   * The half width at which a section's tape reads its input.
   *
   * @param tape The tape, mm.
   * @param girth The tape read at a trial half width.
   * @param guess A half width to start from, mm.
   */
  export function solve(
    tape: number,
    girth: IAutoMovieHumanTrunkTapes.SolveGirth,
    guess: number,
  ): number {
    return implementation.solve(tape, girth, guess);
  }
}
