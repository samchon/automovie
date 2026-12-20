import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMovieEnvironmentPassage } from "./IAutoMovieEnvironmentPassage";

/** A bridge, ramp or flight between two anchors, which alone place it. */
export interface IAutoMovieEnvironmentEntryPassage extends IAutoMovieCompilerNode {
  readonly type: "connect";

  /** The span and its two ends. */
  content: IAutoMovieEnvironmentPassage;

  /** The ends place a passage. */
  place?: never;
}
