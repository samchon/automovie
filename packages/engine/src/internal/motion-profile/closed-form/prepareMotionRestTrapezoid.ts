import type { IAutoMovieMotionProfile } from "@automovie/interface";

import type { IMotionRestLayout } from "./IMotionRestLayout";

/**
 * The trapezoid's layout over a distance. A distance of at least `rate^2 /
 * acceleration` reaches the rate cap after `rate / acceleration` seconds and
 * cruises for the rest; a shorter one is a triangle peaking at `sqrt(D a)`.
 */
export function prepareMotionRestTrapezoid(
  distance: number,
  rate: number,
  acceleration: number,
): IMotionRestLayout {
  const reaches: boolean = distance * acceleration >= rate * rate;
  const accelerating: number = reaches
    ? rate / acceleration
    : Math.sqrt(distance / acceleration);
  const peak: number = reaches ? rate : acceleration * accelerating;
  return {
    distance,
    accelerating,
    cruising: reaches ? (distance - (rate * rate) / acceleration) / rate : 0,
    peak,
    phase: (t: number): IAutoMovieMotionProfile.IState => ({
      value: (acceleration * t * t) / 2,
      rate: acceleration * t,
      acceleration,
    }),
  };
}
