import type { IReadingEntry } from "./IReadingEntry";

/** The begin or the end of a statement that is known, so that none of its names is looked up. */
export interface IOwnEdge {
  readonly type: "own";

  /** The statement. */
  readonly entry: IReadingEntry;

  /** Which of its edges. */
  readonly side: "begin" | "end";
}
