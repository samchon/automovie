import type { Clearance } from "./Clearance";
import type { IWithinContact } from "./IWithinContact";
import { prepareExact as autoMovieMotionHumanAuditTangleMarginPrepareExact } from "./prepareExact";
import { prepareOwn as autoMovieMotionHumanAuditTangleMarginPrepareOwn } from "./prepareOwn";

/**
 * A pair of one body's segments that are neither one part nor joined.
 */
export interface IWithinPair {
  /**
   * One segment.
   */
  i: number;

  /**
   * The other, after it.
   */
  j: number;

  /**
   * The pair's index.
   */
  index: number;

  /**
   * The distance of their centres at which their bounding spheres meet.
   */
  reach: number;

  /**
   * The declared contacts that name the pair.
   */
  contacts: readonly IWithinContact[];

  /**
   * The first's probes in the second.
   */
  forward?: ReturnType<typeof autoMovieMotionHumanAuditTangleMarginPrepareOwn>;

  /**
   * How far apart their link certificate shows them.
   */
  clearance?: Clearance;

  /**
   * The second's probes in the first.
   */
  backward?: ReturnType<typeof autoMovieMotionHumanAuditTangleMarginPrepareOwn>;

  /**
   * Their exact convex depth.
   */
  exact?: ReturnType<typeof autoMovieMotionHumanAuditTangleMarginPrepareExact>;
}
