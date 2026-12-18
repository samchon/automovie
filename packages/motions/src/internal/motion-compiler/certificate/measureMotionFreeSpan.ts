import type { IMotionSpan } from "./IMotionSpan";

/** Rounds that tighten the rate bound, hpp-core's `Nrefine`. */
const ROUNDS = 2;

/**
 * The seconds around one second that a margin cannot cross: the margin over its
 * greatest rate, with the rate bounded again on the smaller span just found.
 *
 * hpp-core's `BodyPairCollision::collisionFreeInterval`,
 * `src/continuous-validation/body-pair-collision.cc` at commit
 * bc815168ed1b95608acf4d42c659827a5fc79ba0 (BSD-2-Clause, Copyright (c) 2014,
 * 2015, 2016, 2018 CNRS, Florent Lamiraux, Joseph Mirabel and Diane Bury). An
 * odd step can exceed its own bound. The even step after it divides by the rate
 * over a wider span than it returns, so its result holds.
 *
 * @param path The whole span, outside which no rate is asked.
 * @param peak The greatest rate over `path`.
 */
export function measureMotionFreeSpan(
  path: IMotionSpan,
  peak: number,
  rate: (start: number, end: number) => number,
  time: number,
  margin: number,
): IMotionSpan {
  let radius: number = reach(margin, peak);
  for (let round: number = 0; round < ROUNDS; ++round) {
    if (time - radius <= path.start && time + radius >= path.end) break;
    const wider: number = around(radius);
    radius = Math.min(wider, around(wider));
  }
  return { start: time - radius, end: time + radius };

  function around(radius: number): number {
    return reach(
      margin,
      rate(
        Math.max(path.start, time - radius),
        Math.min(path.end, time + radius),
      ),
    );
  }
}

/** Seconds a margin lasts at a rate. A margin that cannot move lasts forever. */
function reach(margin: number, rate: number): number {
  return rate === 0 ? Infinity : margin / rate;
}
