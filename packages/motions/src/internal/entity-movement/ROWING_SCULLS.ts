import type { IAutoMovieMotionRowing } from "@automovie/interface";

/**
 * The arc, the slips and the rhythm of the men's single sculls.
 *
 * - The gate stands 62 degrees toward the bow at the catch and 43.5 toward the
 *   stern at the finish. The catch and finish slips are 7.7 and 14.1 degrees,
 *   below 196 N and 98 N of gate force (Holt et al. 2020, Frontiers in Sports
 *   and Active Living 2:589013, Table 1).
 * - The drive takes 0.84 r + 25.1 percent of the cycle at r strokes a minute,
 *   measured from 26 to 36.5 (Kleshnev, ISBS 1996, p. 321).
 */
export const ROWING_SCULLS: Pick<
  IAutoMovieMotionRowing,
  "catch" | "finish" | "slip" | "rhythm"
> = {
  catch: 62,
  finish: 43.5,
  slip: { catch: 7.7, finish: 14.1 },
  rhythm: { slope: 0.0084, intercept: 0.251, minimum: 26, maximum: 36.5 },
};
