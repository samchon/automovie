import type { IAutoMovieMotionInterval, IAutoMovieStagedMotion } from "@automovie/interface";

/** The motion of one free body, which begins to exist at a second inside it. */
export function existsFrom(motion: IAutoMovieStagedMotion, second: number): IAutoMovieStagedMotion {
  const { start, end } = motion.interval;
  const interval: IAutoMovieMotionInterval = { start: second, end };
  return {
    ...motion,
    bodies: motion.bodies.map((body) => ({ ...body, exists: [interval], placements: [{ type: "free", interval, place: 0, attitude: 1 }] })),
    // No order names a body that does not exist in its time.
    orders: [{ interval: { start, end: second }, bodies: new Int32Array(0) }, { interval, bodies: Int32Array.of(0) }],
  };
}
