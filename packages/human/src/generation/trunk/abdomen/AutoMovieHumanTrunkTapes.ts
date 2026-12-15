import type {
  IAutoMovieHumanTrunkSection,
  IAutoMovieHumanTrunkTapes,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_TRUNK_TAPES_PHASES } from "../../../internal/trunk/trunk-tapes/HUMAN_TRUNK_TAPES_PHASES";
import { HUMAN_TRUNK_TAPES_STEPS } from "../../../internal/trunk/trunk-tapes/HUMAN_TRUNK_TAPES_STEPS";
import { humanTrunkTapesHull } from "../../../internal/trunk/trunk-tapes/humanTrunkTapesHull";
import { humanTrunkTapesPoints } from "../../../internal/trunk/trunk-tapes/humanTrunkTapesPoints";
import { humanTrunkTapesSolve } from "../../../internal/trunk/trunk-tapes/humanTrunkTapesSolve";

/**
 * The trunk's tapes, each solved on the hull of the section it wraps at its
 * site (generalization.md, Tapes): a tape is the perimeter of the convex
 * hull of the section's horizontal projection, reliefs included, which is
 * what a tape stretched round the body measures, and a site's half width is
 * bisected until that perimeter is the tape.
 */
export namespace AutoMovieHumanTrunkTapes {
  /** Phases a girth samples. */
  export const PHASES = HUMAN_TRUNK_TAPES_PHASES;

  /** Bisections of a half width. */
  export const STEPS = HUMAN_TRUNK_TAPES_STEPS;

  /**
   * A section's points in its plane `[x, z]`, the reliefs that reach its
   * height moving them along their axes.
   */
  export function points(
    s: IAutoMovieHumanTrunkSection,
    reliefs: readonly IAutoMovieLoftRelief[],
    count: number | undefined = undefined,
  ): IAutoMovieHumanTrunkTapes.PointsResult {
    return humanTrunkTapesPoints(s, reliefs, count);
  }

  /** Hull perimeter of planar points. */
  export function hull(points: IAutoMovieHumanTrunkTapes.HullPoints): number {
    return humanTrunkTapesHull(points);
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
    return humanTrunkTapesSolve(tape, girth, guess);
  }
}
