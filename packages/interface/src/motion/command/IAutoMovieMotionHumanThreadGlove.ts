import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/**
 * Follow the glove stalls by their original material coordinates.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanThreadGlove extends Pick<
  IAutoMovieMotionHumanReach.IThreadGlove,
  "restTriangles" | "stalls"
> {
  readonly type: "glove";
}
