import type { IAutoMovieEnvironmentPassage } from "./IAutoMovieEnvironmentPassage";

/** A bridge, ramp or flight between two anchors, which alone place it. */
export interface IAutoMovieEnvironmentEntryPassage {
  /** Id, unique in the environment. */
  id: string;

  /** The span and its two ends. */
  content: IAutoMovieEnvironmentPassage;

  /** The ends place a passage. */
  place?: never;
}
