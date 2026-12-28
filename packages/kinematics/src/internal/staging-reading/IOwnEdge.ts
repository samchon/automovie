import type { IReadingEntry } from "./IReadingEntry";

/** The begin or the end of a statement that is known, so that none of its names is looked up. */
export interface IOwnEdge {
  /**
   * What is meant of a relation that exclusions cut: this part of it for `own`, and the time from
   * the begin of the first to the end of the last one for `whole`. Both are one for all else.
   */
  readonly type: "own" | "whole";

  /** The statement. */
  readonly entry: IReadingEntry;

  /** Which of its edges. */
  readonly side: "begin" | "end";
}
