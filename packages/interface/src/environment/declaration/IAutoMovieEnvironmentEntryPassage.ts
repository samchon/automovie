import type {
  IAutoMovieChoiceCondition,
  IAutoMovieCompilerNode,
} from "../../compiler";
import type { IAutoMovieEnvironmentPassage } from "./IAutoMovieEnvironmentPassage";

/** A bridge, ramp or flight between two anchors, which alone place it. */
export interface IAutoMovieEnvironmentEntryPassage extends IAutoMovieCompilerNode {
  readonly type: "connect";

  /**
   * The options of the environment under which it stands. A list asks for all of them.
   * Absent, it always stands. Entries that never stand together may share an id.
   */
  when?: IAutoMovieChoiceCondition | readonly IAutoMovieChoiceCondition[];

  /** The span and its two ends. */
  content: IAutoMovieEnvironmentPassage;

  /** The ends place a passage. */
  place?: never;
}
