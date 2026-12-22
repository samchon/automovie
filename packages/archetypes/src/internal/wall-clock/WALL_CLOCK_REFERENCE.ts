import type { AutoMovieArchetypeWallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";

/** An authored layout; none was measured. */
export const WALL_CLOCK_REFERENCE: Readonly<
  Record<AutoMovieArchetypeWallClock.Dimension, number>
> = {
  diameter: 0.3,
  depth: 0.04,
  rim: 0.012,
  hourLength: 0.07,
  minuteLength: 0.105,
  secondLength: 0.115,
  handThickness: 0.0015,
  mass: 0.7,
};
