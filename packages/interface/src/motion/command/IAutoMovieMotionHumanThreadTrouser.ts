import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/**
 * Follow a trouser cuff through the crossing.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanThreadTrouser<
  Instant extends string = string,
> extends Pick<IAutoMovieMotionHumanReach.IThreadTrouser<Instant>, "cuff" | "crossing"> {
  readonly type: "trouser";
}
