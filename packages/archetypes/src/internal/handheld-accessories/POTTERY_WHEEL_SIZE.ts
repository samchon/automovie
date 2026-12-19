import type { AutoMovieArchetypePotteryWheel } from "../../models/props/household/AutoMovieArchetypePotteryWheel";

/**
 * A potter's wheel with a centred clay form. No source is read: the head's
 * height and diameter, the clay's size, how far its wall rises and the mass are
 * provisional construction estimates of a seated studio wheel.
 */
export const POTTERY_WHEEL_SIZE: Readonly<AutoMovieArchetypePotteryWheel.ISize> = {
  height: 0.45,
  head: 0.3,
  clay: 0.06,
  wall: 0.008,
  start: 0.08,
  rise: 0.1,
  mass: 40,
};
