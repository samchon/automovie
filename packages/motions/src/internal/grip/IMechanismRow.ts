import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanOperate,
} from "@automovie/interface";

/**
 * A mechanism: the operate kind whose articulations it moves and the default
 * of its drive's length.
 */
export interface IMechanismRow {
  kind: Exclude<IAutoMovieMotionHumanOperate.IMechanism["kind"], "insert">;
  duration: IAutoMovieMotionHumanDefault.Key;
}
