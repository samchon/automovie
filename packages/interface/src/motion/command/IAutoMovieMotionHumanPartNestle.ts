import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Bring a region of the body to a partner's region and keep it there: spooned
 * sleepers, the chests of a hug, the shoulders of a dap, a chest bump at the top
 * of two leaps.
 *
 * The body moves as a whole in whatever posture its other parts give it, lying,
 * standing or in flight. It closes from `start`, is there at `end` and follows
 * the partner afterwards until the action ends or another part moves it away. Two
 * performers who nestle to each other share the way.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartNestle<
  Instant extends string = string,
> {
  /** Bind the nestle operation after timing succeeds. */
  readonly type: "nestle";

  /** The partner, regions, gap and window without the enclosing clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.INestle<Instant>, "phases">;
}
