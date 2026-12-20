import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/** Follow a trouser cuff through the crossing. */
export interface IAutoMovieMotionHumanThreadTrouser<Instant extends string = string> extends Pick<IAutoMovieMotionHumanReach.IThreadTrouser<Instant>, "cuff" | "crossing"> {
  readonly type: "trouser";
}
