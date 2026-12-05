import type { IAutoMovieMotionHumanKickboxingRing, IAutoMovieVector3 } from "@automovie/interface";

import { prepareCorner as kickboxingRingPrepareCorner } from "../kickboxing-ring/prepareCorner";

/*
 * The knockdown procedure's clock and corner (GLORY Rules 5.05.B.2 to 5 and
 * Appendix 3.D, as inspected in the kickboxing research): the standing fighter
 * goes to the farthest neutral corner and faces the centre before the count
 * starts; the count is one number per elapsed second from that start, readiness
 * is assessed at eight, and an uninterrupted ten ends the contest by knockout.
 * One number per second is the research's implementation of the ten-count, not
 * a timing the rulebook quotes.
 */

/**
 * The neutral corner farther from the fallen fighter.
 * Parameter ring: The ring.
 * Parameter fallen: The fallen fighter's floor point, world metres.
 * Parameter margin: How far inside the ropes the standing fighter waits, metres.
 * Returns: The corner's floor point, world metres.
 */
export function corner(
  ring: IAutoMovieMotionHumanKickboxingRing.IRing,
  fallen: IAutoMovieVector3,
  margin: number = 0,
): IAutoMovieVector3 {
  const cornerOf: ReturnType<typeof kickboxingRingPrepareCorner> =
    kickboxingRingPrepareCorner(ring, margin);
  const a: IAutoMovieVector3 = cornerOf("neutralA");
  const b: IAutoMovieVector3 = cornerOf("neutralB");
  function d(p: IAutoMovieVector3): number {
    return Math.hypot(p.x - fallen.x, p.z - fallen.z);
  }
  return d(a) >= d(b) ? a : b;
}
