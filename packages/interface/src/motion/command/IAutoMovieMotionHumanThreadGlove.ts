import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/** Follow the glove stalls by their original material coordinates. */
export interface IAutoMovieMotionHumanThreadGlove extends Pick<IAutoMovieMotionHumanReach.IThreadGlove, "restTriangles" | "stalls"> {
  readonly type: "glove";
}
